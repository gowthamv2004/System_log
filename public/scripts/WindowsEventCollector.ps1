#Requires -RunAsAdministrator
<#
.SYNOPSIS
    Windows Event Log Collector for Security Dashboard
    
.DESCRIPTION
    This script collects Windows Event Logs and sends them to the security dashboard API.
    It supports real-time monitoring and batch collection modes.
    
.PARAMETER ApiEndpoint
    The API endpoint URL for the windows-events function
    
.PARAMETER ApiKey
    The Supabase anon key for authentication
    
.PARAMETER LogNames
    Array of Windows Event Log names to monitor (default: Security, Application, System)
    
.PARAMETER MaxEvents
    Maximum number of events to collect per batch (default: 100)
    
.PARAMETER IntervalSeconds
    Interval between collections in real-time mode (default: 30)
    
.PARAMETER RealTime
    Enable real-time monitoring mode
    
.EXAMPLE
    .\WindowsEventCollector.ps1 -RealTime
    
.EXAMPLE
    .\WindowsEventCollector.ps1 -LogNames @("Security", "Application") -MaxEvents 50
#>

param(
    [string]$ApiEndpoint = "https://hsshcxruxvcatcnpoilw.supabase.co/functions/v1/windows-events",
    [string]$ApiKey = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Imhzc2hjeHJ1eHZjYXRjbnBvaWx3Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3NjcwNDQwNzQsImV4cCI6MjA4MjYyMDA3NH0.ZWq8wHqPmCzV_PVvpg4R17Js6aV7EjG8JuUdAt-tocI",
    # Log Names for IT System Log Analyzer categories:
    # Security - Authentication, access control, audit events
    # System - Kernel, hardware, drivers, power events
    # Application - App crashes, errors, runtime issues
    # Microsoft-Windows-NetworkProfile/Operational - Network connectivity
    # Microsoft-Windows-Services/Operational - Service control events
    [string[]]$LogNames = @("Security", "Application", "System"),
    [int]$MaxEvents = 100,
    [int]$IntervalSeconds = 5,  # Default 5 seconds for real-time streaming
    [string]$CenterLocation = "",  # Center name for location filtering
    [switch]$RealTime
)

# Configuration
$script:LastEventTimes = @{}
$script:ComputerName = $env:COMPUTERNAME
$script:UserName = $env:USERNAME

# Initialize last event times for each log
foreach ($logName in $LogNames) {
    $script:LastEventTimes[$logName] = (Get-Date).AddMinutes(-5)
}

function Write-Log {
    param([string]$Message, [string]$Level = "INFO")
    $timestamp = Get-Date -Format "yyyy-MM-dd HH:mm:ss"
    $color = switch ($Level) {
        "ERROR" { "Red" }
        "WARNING" { "Yellow" }
        "SUCCESS" { "Green" }
        default { "White" }
    }
    Write-Host "[$timestamp] [$Level] $Message" -ForegroundColor $color
}

function Convert-EventToJson {
    param([System.Diagnostics.Eventing.Reader.EventLogRecord]$Event)
    
    $level = switch ($Event.Level) {
        0 { "Information" }  # LogAlways
        1 { "Critical" }
        2 { "Error" }
        3 { "Warning" }
        4 { "Information" }
        5 { "Verbose" }
        default { "Information" }
    }
    
    # Determine computer name / location
    $locationName = if ($CenterLocation) { $CenterLocation } else { $script:ComputerName }
    
    return @{
        eventId = $Event.Id
        source = $Event.ProviderName
        level = $level
        message = $Event.Message
        timestamp = $Event.TimeCreated.ToString("o")
        computer = $locationName
        category = $Event.TaskDisplayName
        user = $Event.UserId.Value
        processId = $Event.ProcessId
        threadId = $Event.ThreadId
        logType = $Event.LogName  # Track which Windows log this came from
        rawData = @{
            logName = $Event.LogName
            recordId = $Event.RecordId
            keywords = $Event.KeywordsDisplayNames -join ", "
            opcode = $Event.OpcodeDisplayName
            activityId = $Event.ActivityId
            originalComputer = $script:ComputerName
        }
    }
}

function Get-NewEvents {
    param([string]$LogName)
    
    $lastTime = $script:LastEventTimes[$LogName]
    $events = @()
    
    try {
        $filterXml = @"
<QueryList>
  <Query Id="0" Path="$LogName">
    <Select Path="$LogName">*[System[TimeCreated[@SystemTime >= '$($lastTime.ToUniversalTime().ToString("o"))']]]</Select>
  </Query>
</QueryList>
"@
        
        $events = Get-WinEvent -FilterXml $filterXml -MaxEvents $MaxEvents -ErrorAction SilentlyContinue
        
        if ($events -and $events.Count -gt 0) {
            $script:LastEventTimes[$LogName] = ($events | Sort-Object TimeCreated -Descending | Select-Object -First 1).TimeCreated
        }
    }
    catch [System.Exception] {
        if ($_.Exception.Message -notlike "*No events were found*") {
            Write-Log "Error reading $LogName log: $($_.Exception.Message)" "WARNING"
        }
    }
    
    return $events
}

function Send-EventsToApi {
    param([array]$Events)
    
    if ($Events.Count -eq 0) {
        return $true
    }
    
    $jsonEvents = @()
    foreach ($event in $Events) {
        $jsonEvents += Convert-EventToJson -Event $event
    }
    
    $body = @{
        events = $jsonEvents
    } | ConvertTo-Json -Depth 10 -Compress
    
    $headers = @{
        "Content-Type" = "application/json"
        "apikey" = $ApiKey
        "Authorization" = "Bearer $ApiKey"
    }
    
    try {
        $response = Invoke-RestMethod -Uri $ApiEndpoint -Method Post -Headers $headers -Body $body -TimeoutSec 30
        Write-Log "Sent $($Events.Count) events - Processed: $($response.processed), Alerts: $($response.alerts)" "SUCCESS"
        return $true
    }
    catch {
        Write-Log "Failed to send events: $($_.Exception.Message)" "ERROR"
        return $false
    }
}

function Test-ApiConnection {
    Write-Log "Testing API connection..."
    
    $headers = @{
        "apikey" = $ApiKey
        "Authorization" = "Bearer $ApiKey"
    }
    
    try {
        $response = Invoke-RestMethod -Uri $ApiEndpoint -Method Get -Headers $headers -TimeoutSec 10
        if ($response.status -eq "active") {
            Write-Log "API connection successful" "SUCCESS"
            return $true
        }
    }
    catch {
        Write-Log "API connection failed: $($_.Exception.Message)" "ERROR"
    }
    
    return $false
}

function Start-Collection {
    Write-Log "Starting Windows Event Log Collection"
    Write-Log "Computer: $script:ComputerName"
    Write-Log "Monitoring logs: $($LogNames -join ', ')"
    Write-Log "Max events per batch: $MaxEvents"
    
    if (-not (Test-ApiConnection)) {
        Write-Log "Cannot connect to API. Please check your configuration." "ERROR"
        return
    }
    
    if ($RealTime) {
        Write-Log "Real-time mode enabled (interval: ${IntervalSeconds}s)"
        Write-Log "Press Ctrl+C to stop..."
        
        while ($true) {
            $allEvents = @()
            
            foreach ($logName in $LogNames) {
                $events = Get-NewEvents -LogName $logName
                if ($events) {
                    $allEvents += $events
                    Write-Log "Found $($events.Count) new events in $logName"
                }
            }
            
            if ($allEvents.Count -gt 0) {
                Send-EventsToApi -Events $allEvents
            }
            else {
                Write-Log "No new events found"
            }
            
            Start-Sleep -Seconds $IntervalSeconds
        }
    }
    else {
        # One-time collection
        $allEvents = @()
        
        foreach ($logName in $LogNames) {
            Write-Log "Collecting events from $logName..."
            
            try {
                $events = Get-WinEvent -LogName $logName -MaxEvents $MaxEvents -ErrorAction SilentlyContinue
                if ($events) {
                    $allEvents += $events
                    Write-Log "Collected $($events.Count) events from $logName"
                }
            }
            catch {
                Write-Log "Error collecting from $logName`: $($_.Exception.Message)" "WARNING"
            }
        }
        
        if ($allEvents.Count -gt 0) {
            Send-EventsToApi -Events $allEvents
        }
        else {
            Write-Log "No events collected"
        }
    }
    
    Write-Log "Collection complete"
}

# Banner
Write-Host @"

╔═══════════════════════════════════════════════════════════╗
║     Windows Event Log Collector for Security Dashboard    ║
╚═══════════════════════════════════════════════════════════╝

"@ -ForegroundColor Cyan

# Start collection
Start-Collection
