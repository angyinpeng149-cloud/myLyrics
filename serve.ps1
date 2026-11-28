param(
  [int]$Port = 3456
)

Add-Type -AssemblyName System.Web
Add-Type -AssemblyName System.Runtime.WindowsRuntime

$publicDir = Join-Path $PSScriptRoot "public"
$listener = New-Object System.Net.HttpListener
$prefix = "http://localhost:$Port/"
$listener.Prefixes.Add($prefix)
$listener.Start()

Write-Host "Spotify Song Logo app running at $prefix"

$mimeTypes = @{
  ".html" = "text/html; charset=utf-8"
  ".css"  = "text/css; charset=utf-8"
  ".js"   = "text/javascript; charset=utf-8"
  ".svg"  = "image/svg+xml"
  ".png"  = "image/png"
  ".jpg"  = "image/jpeg"
  ".jpeg" = "image/jpeg"
  ".webp" = "image/webp"
  ".ico"  = "image/x-icon"
  ".json" = "application/json; charset=utf-8"
}

# WinRT async helper for Windows Global System Media Transport Controls (GSMTC)
$script:asTaskGeneric = ([System.WindowsRuntimeSystemExtensions].GetMethods() | Where-Object {
  $_.Name -eq 'AsTask' -and $_.GetParameters().Count -eq 1 -and $_.GetParameters()[0].ParameterType.Name -eq 'IAsyncOperation`1'
})[0]

$script:gsmtcMgr = $null
$script:coverCacheKey = ""
$script:coverCacheBytes = $null
$script:coverCacheType = "image/jpeg"
$script:coverCacheUrl = ""

function Await-WinRT {
  param($WinRtTask, [Type]$ResultType)
  $asTask = $script:asTaskGeneric.MakeGenericMethod($ResultType)
  $netTask = $asTask.Invoke($null, @($WinRtTask))
  $netTask.Wait(4000) | Out-Null
  return $netTask.Result
}

function Get-GsmtcManager {
  if ($null -ne $script:gsmtcMgr) { return $script:gsmtcMgr }
  try {
    $mgrType = [Windows.Media.Control.GlobalSystemMediaTransportControlsSessionManager, Windows.Media.Control, ContentType = WindowsRuntime]
    $script:gsmtcMgr = Await-WinRT ($mgrType::RequestAsync()) $mgrType
  } catch {
    $script:gsmtcMgr = $null
  }
  return $script:gsmtcMgr
}

function Read-WinRtThumbnail {
  param($ThumbRef)
  if ($null -eq $ThumbRef) { return $null }
  try {
    $streamType = [Windows.Storage.Streams.IRandomAccessStreamWithContentType, Windows.Storage.Streams, ContentType = WindowsRuntime]
    $stream = Await-WinRT ($ThumbRef.OpenReadAsync()) $streamType
    if ($null -eq $stream -or $stream.Size -le 0) { return $null }
    $size = [uint32]$stream.Size
    $reader = [Windows.Storage.Streams.DataReader, Windows.Storage.Streams, ContentType = WindowsRuntime]::new($stream.GetInputStreamAt(0))
    $loadOp = $reader.LoadAsync($size)
    $null = Await-WinRT $loadOp ([uint32])
    $bytes = New-Object byte[] $size
    $reader.ReadBytes($bytes)
    $ctype = if ($stream.ContentType) { [string]$stream.ContentType } else { "image/jpeg" }
    $reader.Dispose()
    $stream.Dispose()
    return @{ bytes = $bytes; contentType = $ctype }
  } catch {
    return $null
  }
}

function Send-JsonResponse {
  param($Res, [int]$StatusCode, $Object)
  $json = $Object | ConvertTo-Json -Depth 8 -Compress
  $bytes = [System.Text.Encoding]::UTF8.GetBytes($json)
  $Res.StatusCode = $StatusCode
  $Res.ContentType = "application/json; charset=utf-8"
  $Res.Headers["Cache-Control"] = "no-store"
  $Res.OutputStream.Write($bytes, 0, $bytes.Length)
  $Res.Close()
}

function Fetch-Utf8String {
  param([string]$Url, [hashtable]$Headers = @{})
  $wc = New-Object System.Net.WebClient
  $wc.Encoding = [System.Text.Encoding]::UTF8
  $wc.Headers.Add("User-Agent", "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36")
  foreach ($k in $Headers.Keys) {
    $wc.Headers.Set($k, $Headers[$k])
  }
  try {
    return $wc.DownloadString($Url)
  } finally {
    $wc.Dispose()
  }
}

function Fetch-Utf8Json {
  param([string]$Url, [hashtable]$Headers = @{})
  $raw = Fetch-Utf8String -Url $Url -Headers $Headers
  if ([string]::IsNullOrWhiteSpace($raw)) { return $null }
  return ($raw | ConvertFrom-Json)
}

function Strip-LrcTimestamps {
  param([string]$Lrc)
  if ([string]::IsNullOrWhiteSpace($Lrc)) { return "" }
  $decoded = [System.Web.HttpUtility]::HtmlDecode($Lrc)
  $lines = $decoded -split "`r?`n" | ForEach-Object {
    $line = $_
    if ($line -match '^\s*\[(ti|ar|al|by|offset|re|ve):.*\]\s*$') { return $null }
    ($line -replace '^\s*(\[\d{1,2}:\d{2}(?:[.:]\d{1,3})?\])+\s*', '').TrimEnd()
  } | Where-Object { $null -ne $_ }
  return ($lines -join "`n").Trim()
}

function Parse-SyncedLrc {
  param([string]$Lrc)
  if ([string]::IsNullOrWhiteSpace($Lrc)) { return @() }
  $decoded = [System.Web.HttpUtility]::HtmlDecode($Lrc)
  $entries = New-Object System.Collections.ArrayList

  foreach ($rawLine in ($decoded -split "`r?`n")) {
    if ($rawLine -match '^\s*\[(ti|ar|al|by|offset|re|ve):.*\]\s*$') { continue }
    $matches = [regex]::Matches($rawLine, '\[(\d{1,2}):(\d{2})(?:[.:](\d{1,3}))?\]')
    if ($matches.Count -eq 0) { continue }
    $text = ([regex]::Replace($rawLine, '\[(\d{1,2}):(\d{2})(?:[.:](\d{1,3}))?\]', '')).Trim()
    foreach ($m in $matches) {
      $min = [int]$m.Groups[1].Value
      $sec = [int]$m.Groups[2].Value
      $fracStr = $m.Groups[3].Value
      $frac = 0.0
      if ($fracStr.Length -eq 1) { $frac = [int]$fracStr / 10.0 }
      elseif ($fracStr.Length -eq 2) { $frac = [int]$fracStr / 100.0 }
      elseif ($fracStr.Length -eq 3) { $frac = [int]$fracStr / 1000.0 }
      $timeSec = [math]::Round($min * 60 + $sec + $frac, 3)
      $null = $entries.Add(@{ time = $timeSec; text = $text })
    }
  }

  $sorted = $entries | Sort-Object -Property { $_.time }
  return @($sorted)
}

function Normalize-Compare {
  param([string]$Text)
  if ([string]::IsNullOrWhiteSpace($Text)) { return "" }
  return (($Text.ToLowerInvariant() -replace '[^\p{L}\p{N}]+', ' ').Trim())
}

function Test-TrackArtistMatch {
  param([string]$TargetTrack, [string]$TargetArtist, [string]$CandTrack, [string]$CandArtist)
  $nt = Normalize-Compare $TargetTrack
  $na = Normalize-Compare $TargetArtist
  $ct = Normalize-Compare $CandTrack
  $ca = Normalize-Compare $CandArtist

  $trackOk = ($nt -eq "") -or ($ct -eq "") -or ($ct -like "*$nt*") -or ($nt -like "*$ct*")
  $artistOk = ($na -eq "") -or ($ca -eq "") -or ($ca -like "*$na*") -or ($na -like "*$ca*")
  return ($trackOk -and $artistOk)
}

$script:spotifyUrlCache = @{}

function Find-SpotifyTrackUrl {
  param([string]$Track, [string]$Artist)
  if ([string]::IsNullOrWhiteSpace($Track)) { return "" }

  $cacheKey = "$Artist|$Track"
  if ($script:spotifyUrlCache.ContainsKey($cacheKey)) {
    return $script:spotifyUrlCache[$cacheKey]
  }

  $cleanTrack = ($Track -replace '\s*[\(\[].*?[\)\]]', '').Trim()
  $primaryArtist = ($Artist -split ',\s*|\s*&\s*|\s+feat\.?\s+')[0].Trim()
  $plainQuery = if ($primaryArtist) { "$cleanTrack $primaryArtist" } else { $cleanTrack }
  $encodedQ = ([System.Uri]::EscapeDataString("site:open.spotify.com/track $plainQuery") -replace '%20', '+')

  foreach ($searchUrl in @(
    "https://html.duckduckgo.com/html/?q=$encodedQ",
    "https://lite.duckduckgo.com/lite/?q=$encodedQ"
  )) {
    try {
      $html = Fetch-Utf8String -Url $searchUrl -Headers @{ "Accept" = "text/html,application/xhtml+xml"; "Accept-Language" = "en-US,en;q=0.9" }
      $m = [regex]::Match($html, 'open\.spotify\.com(?:%2F|/)track(?:%2F|/)([a-zA-Z0-9]{22})', [System.Text.RegularExpressions.RegexOptions]::IgnoreCase)
      if ($m.Success) {
        $foundUrl = "https://open.spotify.com/track/$($m.Groups[1].Value)"
        $script:spotifyUrlCache[$cacheKey] = $foundUrl
        return $foundUrl
      }
    } catch {}
  }

  return ""
}

function Find-CoverUrlFallback {
  param([string]$Track, [string]$Artist)
  $cleanTrack = ($Track -replace '\s*[\(\[].*?[\)\]]', '').Trim()
  $primaryArtist = ($Artist -split ',\s*|\s*&\s*|\s+feat\.?\s+')[0].Trim()
  $plainQuery = if ($primaryArtist) { "$cleanTrack $primaryArtist" } else { $cleanTrack }

  # 1. Deezer structured + plain search
  foreach ($q in @("artist:`"$primaryArtist`" track:`"$cleanTrack`"", $plainQuery)) {
    if ([string]::IsNullOrWhiteSpace($q)) { continue }
    try {
      $dz = Fetch-Utf8Json -Url "https://api.deezer.com/search?q=$([System.Uri]::EscapeDataString($q))&limit=1"
      if ($dz -and $dz.data -and $dz.data.Count -gt 0) {
        $alb = $dz.data[0].album
        if ($alb.cover_xl) { return [string]$alb.cover_xl }
        if ($alb.cover_big) { return [string]$alb.cover_big }
        if ($alb.cover_medium) { return [string]$alb.cover_medium }
      }
    } catch {}
  }

  # 2. iTunes Search API (600x600 high-res cover art)
  try {
    $it = Fetch-Utf8Json -Url "https://itunes.apple.com/search?term=$([System.Uri]::EscapeDataString($plainQuery))&entity=song&limit=1"
    if ($it -and $it.results -and $it.results.Count -gt 0 -and $it.results[0].artworkUrl100) {
      return ([string]$it.results[0].artworkUrl100 -replace '100x100bb', '600x600bb')
    }
  } catch {}

  return ""
}

function Get-ActiveMediaSession {
  $mgr = Get-GsmtcManager
  if ($null -eq $mgr) { return $null }
  try {
    $sessions = $mgr.GetSessions()
    foreach ($s in $sessions) {
      $appId = [string]$s.SourceAppUserModelId
      if ($appId -match 'spotify') {
        return $s
      }
    }
    return $mgr.GetCurrentSession()
  } catch {
    return $null
  }
}

function Invoke-MediaControl {
  param([string]$Action, [double]$Position = 0.0)
  $session = Get-ActiveMediaSession
  if ($null -eq $session) {
    return @{ ok = $false; error = "No active Spotify/media session found." }
  }

  try {
    $result = $false
    switch ($Action.ToLowerInvariant()) {
      "prev" {
        $result = Await-WinRT ($session.TrySkipPreviousAsync()) ([bool])
      }
      "next" {
        $result = Await-WinRT ($session.TrySkipNextAsync()) ([bool])
      }
      "toggle" {
        $result = Await-WinRT ($session.TryTogglePlayPauseAsync()) ([bool])
      }
      "play" {
        $result = Await-WinRT ($session.TryPlayAsync()) ([bool])
      }
      "pause" {
        $result = Await-WinRT ($session.TryPauseAsync()) ([bool])
      }
      "seek" {
        $ticks = [TimeSpan]::FromSeconds([math]::Max(0.0, $Position)).Ticks
        $result = Await-WinRT ($session.TryChangePlaybackPositionAsync([int64]$ticks)) ([bool])
      }
      default {
        return @{ ok = $false; error = "Unknown action: $Action" }
      }
    }
    return @{ ok = [bool]$result; action = $Action }
  } catch {
    return @{ ok = $false; error = $_.Exception.Message }
  }
}

function Get-NowPlaying {
  $target = Get-ActiveMediaSession
  if ($null -ne $target) {
    try {
        $propsType = [Windows.Media.Control.GlobalSystemMediaTransportControlsSessionMediaProperties, Windows.Media.Control, ContentType = WindowsRuntime]
        $props = Await-WinRT ($target.TryGetMediaPropertiesAsync()) $propsType
        $playback = $target.GetPlaybackInfo()
        $timeline = $target.GetTimelineProperties()

        $track = if ($props -and $props.Title) { [string]$props.Title } else { "" }
        $artist = if ($props -and $props.Artist) { [string]$props.Artist } else { "" }
        $album = if ($props -and $props.AlbumTitle) { [string]$props.AlbumTitle } else { "" }

        if (-not [string]::IsNullOrWhiteSpace($track)) {
          $playing = ($null -ne $playback -and [int]$playback.PlaybackStatus -eq 4)
          $duration = 0.0
          $position = 0.0
          if ($null -ne $timeline) {
            $duration = [math]::Max(0.0, $timeline.EndTime.TotalSeconds)
            $basePos = [math]::Max(0.0, $timeline.Position.TotalSeconds)
            if ($playing -and $timeline.LastUpdatedTime.Year -gt 2000) {
              $elapsed = ([DateTimeOffset]::UtcNow - $timeline.LastUpdatedTime).TotalSeconds
              if ($elapsed -gt 0 -and $elapsed -lt 3600) {
                $position = $basePos + $elapsed
              } else {
                $position = $basePos
              }
            } else {
              $position = $basePos
            }
            if ($duration -gt 0 -and $position -gt $duration) {
              $position = $duration
            }
          }

          $key = "$artist|$track"
          if ($key -ne $script:coverCacheKey) {
            $script:coverCacheKey = $key
            $script:coverCacheBytes = $null
            $script:coverCacheUrl = ""

            $thumb = Read-WinRtThumbnail -ThumbRef $props.Thumbnail
            if ($null -ne $thumb) {
              $script:coverCacheBytes = $thumb.bytes
              $script:coverCacheType = $thumb.contentType
            } else {
              $script:coverCacheUrl = Find-CoverUrlFallback -Track $track -Artist $artist
            }
          }

          $coverUrl = ""
          if ($null -ne $script:coverCacheBytes) {
            $coverUrl = "/api/now-playing-cover?v=$([System.Uri]::EscapeDataString($key))"
          } elseif ($script:coverCacheUrl) {
            $coverUrl = $script:coverCacheUrl
          }

          return @{
            active    = $true
            source    = "Windows Media Session"
            app       = [string]$target.SourceAppUserModelId
            track     = $track
            artist    = $artist
            album     = $album
            playing   = $playing
            position  = [math]::Round($position, 3)
            duration  = [math]::Round($duration, 3)
            cover_url = $coverUrl
          }
        }
    } catch {}
  }

  # Fallback: Spotify Desktop window title ("Artist - Track")
  try {
    $spotifyProc = Get-Process -Name "Spotify" -ErrorAction SilentlyContinue | Where-Object {
      -not [string]::IsNullOrWhiteSpace($_.MainWindowTitle) -and $_.MainWindowTitle -notmatch '^Spotify(\s+(Free|Premium))?$'
    } | Select-Object -First 1

    if ($spotifyProc) {
      $title = $spotifyProc.MainWindowTitle.Trim()
      $parts = $title -split '\s+-\s+', 2
      $artist = if ($parts.Length -eq 2) { $parts[0].Trim() } else { "" }
      $track = if ($parts.Length -eq 2) { $parts[1].Trim() } else { $title }

      $key = "$artist|$track"
      if ($key -ne $script:coverCacheKey) {
        $script:coverCacheKey = $key
        $script:coverCacheBytes = $null
        $script:coverCacheUrl = Find-CoverUrlFallback -Track $track -Artist $artist
      }

      return @{
        active    = $true
        source    = "Spotify Desktop"
        app       = "Spotify.exe"
        track     = $track
        artist    = $artist
        album     = ""
        playing   = $true
        position  = 0.0
        duration  = 0.0
        cover_url = $script:coverCacheUrl
      }
    }
  } catch {}

  return @{
    active    = $false
    source    = $null
    app       = ""
    track     = ""
    artist    = ""
    album     = ""
    playing   = $false
    position  = 0.0
    duration  = 0.0
    cover_url = ""
  }
}

function Get-TrackMetadata {
  param([string]$CanonicalUrl)
  $track = ""
  $artist = ""

  try {
    $html = Fetch-Utf8String -Url $CanonicalUrl -Headers @{ "Accept-Language" = "en-US,en;q=0.9" }

    $titleMatch = [regex]::Match($html, '<title>(.*?)</title>', [System.Text.RegularExpressions.RegexOptions]::Singleline)
    if ($titleMatch.Success) {
      $pageTitle = [System.Web.HttpUtility]::HtmlDecode($titleMatch.Groups[1].Value).Trim()
      $m = [regex]::Match($pageTitle, '^(.+?)\s*-\s*song(?:\s+and\s+lyrics)?\s+by\s+(.+?)\s*\|\s*Spotify$', [System.Text.RegularExpressions.RegexOptions]::IgnoreCase)
      if ($m.Success) {
        $track = $m.Groups[1].Value.Trim()
        $artist = $m.Groups[2].Value.Trim()
      }
    }

    if ([string]::IsNullOrWhiteSpace($track)) {
      $ogTitle = [regex]::Match($html, '<meta\s+property="og:title"\s+content="([^"]+)"', [System.Text.RegularExpressions.RegexOptions]::IgnoreCase)
      if ($ogTitle.Success) {
        $track = [System.Web.HttpUtility]::HtmlDecode($ogTitle.Groups[1].Value).Trim()
      }
    }

    if ([string]::IsNullOrWhiteSpace($artist)) {
      $ogDesc = [regex]::Match($html, '<meta\s+property="og:description"\s+content="([^"]+)"', [System.Text.RegularExpressions.RegexOptions]::IgnoreCase)
      if ($ogDesc.Success) {
        $desc = [System.Web.HttpUtility]::HtmlDecode($ogDesc.Groups[1].Value).Trim()
        $parts = $desc -split '\s*·\s*'
        if ($parts.Length -ge 1) {
          $artist = $parts[0].Trim()
        }
      }
    }
  } catch {}

  if ([string]::IsNullOrWhiteSpace($track)) {
    try {
      $encoded = [System.Uri]::EscapeDataString($CanonicalUrl)
      $oembed = Fetch-Utf8Json -Url "https://open.spotify.com/oembed?url=$encoded"
      if ($oembed.title) { $track = [string]$oembed.title }
    } catch {}
  }

  return @{ track = $track; artist = $artist }
}

# --- Provider 1: LRCLIB (Global) ---
function Search-Lrclib {
  param([string]$Track, [string]$Artist)
  $headers = @{ "User-Agent" = "SpotifySongLogoViewer/1.0 (https://localhost)" }

  if ($Track -and $Artist) {
    try {
      $exactUrl = "https://lrclib.net/api/get?track_name=$([System.Uri]::EscapeDataString($Track))&artist_name=$([System.Uri]::EscapeDataString($Artist))"
      $exact = Fetch-Utf8Json -Url $exactUrl -Headers $headers
      if ($exact) {
        $synced = if (-not [string]::IsNullOrWhiteSpace($exact.syncedLyrics)) { Parse-SyncedLrc $exact.syncedLyrics } else { @() }
        $plain = if (-not [string]::IsNullOrWhiteSpace($exact.plainLyrics)) { $exact.plainLyrics.Trim() } elseif ($synced.Count -gt 0) { Strip-LrcTimestamps $exact.syncedLyrics } else { "" }
        if ($plain -or $synced.Count -gt 0) {
          return @{ lyrics = $plain; synced = $synced; source = "LRCLIB"; instrumental = [bool]$exact.instrumental }
        }
        if ($exact.instrumental -eq $true) {
          return @{ lyrics = ""; synced = @(); source = "LRCLIB"; instrumental = $true }
        }
      }
    } catch {}
  }

  $queries = @()
  if ($Track -and $Artist) {
    $queries += "https://lrclib.net/api/search?track_name=$([System.Uri]::EscapeDataString($Track))&artist_name=$([System.Uri]::EscapeDataString($Artist))"
  } elseif ($Track) {
    $queries += "https://lrclib.net/api/search?track_name=$([System.Uri]::EscapeDataString($Track))"
  }

  foreach ($url in $queries) {
    try {
      $results = Fetch-Utf8Json -Url $url -Headers $headers
      if ($results -is [System.Array] -and $results.Length -gt 0) {
        # Prefer results that have syncedLyrics first
        $ordered = @($results | Where-Object { -not [string]::IsNullOrWhiteSpace($_.syncedLyrics) }) + @($results | Where-Object { [string]::IsNullOrWhiteSpace($_.syncedLyrics) })
        foreach ($item in $ordered) {
          if (Test-TrackArtistMatch -TargetTrack $Track -TargetArtist $Artist -CandTrack ([string]$item.trackName) -CandArtist ([string]$item.artistName)) {
            $synced = if (-not [string]::IsNullOrWhiteSpace($item.syncedLyrics)) { Parse-SyncedLrc $item.syncedLyrics } else { @() }
            $plain = if (-not [string]::IsNullOrWhiteSpace($item.plainLyrics)) { $item.plainLyrics.Trim() } elseif ($synced.Count -gt 0) { Strip-LrcTimestamps $item.syncedLyrics } else { "" }
            if ($plain -or $synced.Count -gt 0) {
              return @{ lyrics = $plain; synced = $synced; source = "LRCLIB"; instrumental = [bool]$item.instrumental }
            }
          }
        }
      }
    } catch {}
  }

  return $null
}

# --- Provider 2: QQ Music (China) ---
function Search-QQMusic {
  param([string]$Track, [string]$Artist)
  $q = if ($Artist) { "$Track $Artist" } else { $Track }
  $headers = @{ "Referer" = "https://y.qq.com/" }

  try {
    $searchUrl = "https://c.y.qq.com/soso/fcgi-bin/client_search_cp?w=$([System.Uri]::EscapeDataString($q))&format=json&n=5"
    $search = Fetch-Utf8Json -Url $searchUrl -Headers $headers
    $songs = $search.data.song.list
    if ($songs) {
      foreach ($song in $songs) {
        $candTrack = [string]$song.songname
        $candArtist = if ($song.singer -and $song.singer.Count -gt 0) { ($song.singer | ForEach-Object { $_.name }) -join ", " } else { "" }
        if (-not (Test-TrackArtistMatch -TargetTrack $Track -TargetArtist $Artist -CandTrack $candTrack -CandArtist $candArtist)) { continue }
        $mid = [string]$song.songmid
        if ([string]::IsNullOrWhiteSpace($mid)) { continue }

        $lyricUrl = "https://c.y.qq.com/lyric/fcgi-bin/fcg_query_lyric_new.fcg?songmid=$([System.Uri]::EscapeDataString($mid))&format=json&nobase64=1"
        $lrcData = Fetch-Utf8Json -Url $lyricUrl -Headers $headers
        if ($lrcData -and -not [string]::IsNullOrWhiteSpace($lrcData.lyric)) {
          $cleaned = Strip-LrcTimestamps $lrcData.lyric
          if ($cleaned -and $cleaned -notmatch '纯音乐，请欣赏') {
            return @{ lyrics = $cleaned; synced = (Parse-SyncedLrc $lrcData.lyric); source = "QQ Music"; instrumental = $false }
          }
        }
      }
    }
  } catch {}
  return $null
}

# --- Provider 3: NetEase Cloud Music (China) ---
function Search-NetEase {
  param([string]$Track, [string]$Artist)
  $q = if ($Artist) { "$Track $Artist" } else { $Track }
  $headers = @{ "Referer" = "https://music.163.com/" }

  try {
    $searchUrl = "https://music.163.com/api/search/get/web?s=$([System.Uri]::EscapeDataString($q))&type=1&limit=5"
    $search = Fetch-Utf8Json -Url $searchUrl -Headers $headers
    $songs = $search.result.songs
    if ($songs) {
      foreach ($song in $songs) {
        $candTrack = [string]$song.name
        $candArtist = if ($song.artists -and $song.artists.Count -gt 0) { ($song.artists | ForEach-Object { $_.name }) -join ", " } else { "" }
        if (-not (Test-TrackArtistMatch -TargetTrack $Track -TargetArtist $Artist -CandTrack $candTrack -CandArtist $candArtist)) { continue }
        $id = [string]$song.id
        if ([string]::IsNullOrWhiteSpace($id)) { continue }

        $lyricUrl = "https://music.163.com/api/song/lyric?id=$id&lv=1&tv=1"
        $lrcData = Fetch-Utf8Json -Url $lyricUrl -Headers $headers
        if ($lrcData -and $lrcData.lrc -and -not [string]::IsNullOrWhiteSpace($lrcData.lrc.lyric)) {
          $cleaned = Strip-LrcTimestamps $lrcData.lrc.lyric
          if ($cleaned -and $cleaned -notmatch '纯音乐，请欣赏') {
            return @{ lyrics = $cleaned; synced = (Parse-SyncedLrc $lrcData.lrc.lyric); source = "NetEase Cloud Music"; instrumental = $false }
          }
        }
      }
    }
  } catch {}
  return $null
}

# --- Provider 4: KuGou Music (China) ---
function Search-KuGou {
  param([string]$Track, [string]$Artist)
  $q = if ($Artist) { "$Track $Artist" } else { $Track }

  try {
    $searchUrl = "https://mobilecdn.kugou.com/api/v3/search/song?format=json&keyword=$([System.Uri]::EscapeDataString($q))&page=1&pagesize=5"
    $search = Fetch-Utf8Json -Url $searchUrl
    $items = $search.data.info
    if ($items) {
      foreach ($song in $items) {
        $candTrack = [string]$song.songname
        $candArtist = [string]$song.singername
        if (-not (Test-TrackArtistMatch -TargetTrack $Track -TargetArtist $Artist -CandTrack $candTrack -CandArtist $candArtist)) { continue }
        $hash = [string]$song.hash
        $dur = [int]$song.duration * 1000
        if ([string]::IsNullOrWhiteSpace($hash)) { continue }

        $krcSearchUrl = "https://krcs.kugou.com/search?ver=1&man=yes&client=mobi&keyword=$([System.Uri]::EscapeDataString($q))&duration=$dur&hash=$hash"
        $krcSearch = Fetch-Utf8Json -Url $krcSearchUrl
        if ($krcSearch -and $krcSearch.candidates -and $krcSearch.candidates.Count -gt 0) {
          $cand = $krcSearch.candidates[0]
          $dlUrl = "https://lyrics.kugou.com/download?ver=1&client=pc&id=$($cand.id)&accesskey=$($cand.accesskey)&fmt=lrc&charset=utf8"
          $dl = Fetch-Utf8Json -Url $dlUrl
          if ($dl -and -not [string]::IsNullOrWhiteSpace($dl.content)) {
            $rawBytes = [System.Convert]::FromBase64String($dl.content)
            $lrcText = [System.Text.Encoding]::UTF8.GetString($rawBytes)
            $cleaned = Strip-LrcTimestamps $lrcText
            if ($cleaned -and $cleaned -notmatch '纯音乐，请欣赏') {
              return @{ lyrics = $cleaned; synced = (Parse-SyncedLrc $lrcText); source = "KuGou Music"; instrumental = $false }
            }
          }
        }
      }
    }
  } catch {}
  return $null
}

# --- Provider 5: Deezer (Europe) ---
function Search-DeezerAssisted {
  param([string]$Track, [string]$Artist)
  $q = if ($Artist) { "artist:`"$Artist`" track:`"$Track`"" } else { $Track }
  try {
    $dzUrl = "https://api.deezer.com/search?q=$([System.Uri]::EscapeDataString($q))&limit=3"
    $dz = Fetch-Utf8Json -Url $dzUrl
    if ($dz -and $dz.data -and $dz.data.Count -gt 0) {
      $hit = $dz.data[0]
      $dzTrack = if ($hit.title_short) { [string]$hit.title_short } else { [string]$hit.title }
      $dzArtist = [string]$hit.artist.name
      if ($dzTrack -and $dzArtist -and (($dzTrack -ne $Track) -or ($dzArtist -ne $Artist))) {
        $fromLrc = Search-Lrclib -Track $dzTrack -Artist $dzArtist
        if ($fromLrc -and $fromLrc.lyrics) {
          $fromLrc.source = "Deezer + LRCLIB"
          return $fromLrc
        }
      }
    }
  } catch {}
  return $null
}

# --- Provider 6: lyrics.ovh ---
function Search-LyricsOvh {
  param([string]$Track, [string]$Artist)
  if (-not $Track -or -not $Artist) { return $null }
  try {
    $ovhUrl = "https://api.lyrics.ovh/v1/$([System.Uri]::EscapeDataString($Artist))/$([System.Uri]::EscapeDataString($Track))"
    $ovh = Fetch-Utf8Json -Url $ovhUrl
    if ($ovh -and -not [string]::IsNullOrWhiteSpace($ovh.lyrics)) {
      return @{ lyrics = $ovh.lyrics.Trim(); synced = @(); source = "lyrics.ovh"; instrumental = $false }
    }
  } catch {}
  return $null
}

function Find-LyricsMultiRegion {
  param([string]$Track, [string]$Artist)

  $cleanTrack = ($Track -replace '\s*[\(\[].*?(?:feat\.|ft\.|remaster|radio edit|version).*?[\)\]]', '').Trim()
  $primaryArtist = ($Artist -split ',\s*|\s*&\s*|\s+feat\.?\s+')[0].Trim()
  $checked = @("LRCLIB", "QQ Music", "NetEase Cloud Music", "KuGou", "Deezer", "lyrics.ovh")

  $res = Search-Lrclib -Track $Track -Artist $Artist
  if ($res -and $res.lyrics) { $res.checked = $checked; return $res }
  if ($cleanTrack -ne $Track -or $primaryArtist -ne $Artist) {
    $res = Search-Lrclib -Track $cleanTrack -Artist $primaryArtist
    if ($res -and $res.lyrics) { $res.checked = $checked; return $res }
  }

  $res = Search-QQMusic -Track $cleanTrack -Artist $primaryArtist
  if ($res -and $res.lyrics) { $res.checked = $checked; return $res }

  $res = Search-NetEase -Track $cleanTrack -Artist $primaryArtist
  if ($res -and $res.lyrics) { $res.checked = $checked; return $res }

  $res = Search-KuGou -Track $cleanTrack -Artist $primaryArtist
  if ($res -and $res.lyrics) { $res.checked = $checked; return $res }

  $res = Search-DeezerAssisted -Track $cleanTrack -Artist $primaryArtist
  if ($res -and $res.lyrics) { $res.checked = $checked; return $res }

  $res = Search-LyricsOvh -Track $cleanTrack -Artist $primaryArtist
  if ($res -and $res.lyrics) { $res.checked = $checked; return $res }

  return @{ lyrics = ""; synced = @(); source = $null; instrumental = $false; checked = $checked }
}

try {
  while ($listener.IsListening) {
    $context = $listener.GetContext()
    $req = $context.Request
    $res = $context.Response

    try {
      $path = $req.Url.AbsolutePath
      $query = [System.Web.HttpUtility]::ParseQueryString($req.Url.Query, [System.Text.Encoding]::UTF8)

      if ($path -eq "/api/now-playing") {
        $np = Get-NowPlaying
        Send-JsonResponse -Res $res -StatusCode 200 -Object $np
        continue
      }

      if ($path -eq "/api/control") {
        $action = $query["action"]
        $posStr = $query["position"]
        $posVal = 0.0
        if (-not [string]::IsNullOrWhiteSpace($posStr)) {
          [double]::TryParse($posStr, [System.Globalization.NumberStyles]::Float, [System.Globalization.CultureInfo]::InvariantCulture, [ref]$posVal) | Out-Null
        }
        $ctrlRes = Invoke-MediaControl -Action $action -Position $posVal
        $code = if ($ctrlRes.ok) { 200 } else { 400 }
        Send-JsonResponse -Res $res -StatusCode $code -Object $ctrlRes
        continue
      }

      if ($path -eq "/api/now-playing-cover") {
        if ($null -ne $script:coverCacheBytes) {
          $res.StatusCode = 200
          $res.ContentType = $script:coverCacheType
          $res.Headers["Cache-Control"] = "no-store"
          $res.OutputStream.Write($script:coverCacheBytes, 0, $script:coverCacheBytes.Length)
          $res.Close()
        } else {
          $res.StatusCode = 404
          $res.Close()
        }
        continue
      }

      if ($path -eq "/api/spotify-url") {
        $qTrack = $query["track"]
        $qArtist = $query["artist"]
        if ([string]::IsNullOrWhiteSpace($qTrack)) {
          Send-JsonResponse -Res $res -StatusCode 400 -Object @{ error = "Missing track parameter." }
          continue
        }
        $spUrl = Find-SpotifyTrackUrl -Track $qTrack -Artist $qArtist
        Send-JsonResponse -Res $res -StatusCode 200 -Object @{ url = $spUrl }
        continue
      }

      if ($path -eq "/api/oembed") {
        $rawUrl = $query["url"]
        if ([string]::IsNullOrWhiteSpace($rawUrl)) {
          Send-JsonResponse -Res $res -StatusCode 400 -Object @{ error = "Missing url parameter." }
          continue
        }

        $encoded = [System.Uri]::EscapeDataString($rawUrl)
        $oembedUrl = "https://open.spotify.com/oembed?url=$encoded"
        $upstream = Fetch-Utf8Json -Url $oembedUrl
        Send-JsonResponse -Res $res -StatusCode 200 -Object @{
          thumbnail_url = $upstream.thumbnail_url
          width         = $upstream.thumbnail_width
          height        = $upstream.thumbnail_height
          title         = $upstream.title
        }
        continue
      }

      if ($path -eq "/api/lyrics") {
        $rawUrl = $query["url"]
        $customTrack = $query["track"]
        $customArtist = $query["artist"]

        $track = if ($customTrack) { $customTrack.Trim() } else { "" }
        $artist = if ($customArtist) { $customArtist.Trim() } else { "" }

        if ([string]::IsNullOrWhiteSpace($track) -and -not [string]::IsNullOrWhiteSpace($rawUrl)) {
          $meta = Get-TrackMetadata -CanonicalUrl $rawUrl
          $track = $meta.track
          $artist = $meta.artist
        }

        if ([string]::IsNullOrWhiteSpace($track)) {
          Send-JsonResponse -Res $res -StatusCode 404 -Object @{
            track        = ""
            artist       = ""
            lyrics       = ""
            synced       = @()
            source       = $null
            instrumental = $false
            checked      = @()
            error        = "Could not identify track title from Spotify."
          }
          continue
        }

        $found = Find-LyricsMultiRegion -Track $track -Artist $artist
        Send-JsonResponse -Res $res -StatusCode 200 -Object @{
          track        = $track
          artist       = $artist
          lyrics       = $found.lyrics
          synced       = $found.synced
          source       = $found.source
          instrumental = $found.instrumental
          checked      = $found.checked
        }
        continue
      }

      if ($path -eq "/") { $path = "/index.html" }
      $relPath = $path.TrimStart("/").Replace("/", "\")
      $fullPath = [System.IO.Path]::GetFullPath((Join-Path $publicDir $relPath))

      if (-not $fullPath.StartsWith($publicDir, [System.StringComparison]::OrdinalIgnoreCase) -or -not (Test-Path $fullPath -PathType Leaf)) {
        $res.StatusCode = 404
        $bytes = [System.Text.Encoding]::UTF8.GetBytes("Not found")
        $res.ContentType = "text/plain; charset=utf-8"
        $res.OutputStream.Write($bytes, 0, $bytes.Length)
        $res.Close()
        continue
      }

      $ext = [System.IO.Path]::GetExtension($fullPath).ToLowerInvariant()
      $res.ContentType = if ($mimeTypes.ContainsKey($ext)) { $mimeTypes[$ext] } else { "application/octet-stream" }
      $bytes = [System.IO.File]::ReadAllBytes($fullPath)
      $res.StatusCode = 200
      $res.OutputStream.Write($bytes, 0, $bytes.Length)
      $res.Close()
    } catch {
      Send-JsonResponse -Res $res -StatusCode 500 -Object @{ error = $_.Exception.Message }
    }
  }
} finally {
  $listener.Stop()
}
