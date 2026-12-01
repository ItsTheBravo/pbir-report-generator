param(
    [ValidateSet('all', 'folder', 'model', 'refresh', 'reports', 'schedule')][string]$Step = 'all',
    # Publish only these reports (display names); all three when omitted
    [string[]]$Only,
    [string]$AzCli = 'az'
)
# Publishes the Example Client (FIELD) model and its three reports (dashboard, Image Recognition, house-style remaster of
# the dashboard) to the ExampleClient folder of Example Workspace and sets the daily refresh.
# Every step creates the ExampleClient folder if it is missing; new items are created in it and ExampleClient items found outside it are moved in.
# Needs an Azure CLI login as a Example Workspace admin or member (az login). Day-to-day publishing from Power BI Desktop also works (see the SOP).
$ErrorActionPreference = 'Stop'
$root = Split-Path $PSScriptRoot
$workspaceName = 'Example Workspace'
$folderName = 'ExampleClient'
$modelName = 'Example Client (FIELD)'
$reports = @('Example Client (FIELD)', 'Example Client - Image Recognition', 'Example Client (FIELD) - Remastered')
if (-not (Test-Path $AzCli)) { $AzCli = 'az' }

$tokens = @{}
function Get-Token([string]$Resource) {
    if (-not $tokens[$Resource]) { $tokens[$Resource] = (& $AzCli account get-access-token --resource $Resource -o json | ConvertFrom-Json).accessToken }
    $tokens[$Resource]
}
function Invoke-Fab([string]$Method, [string]$Path, $Body) {
    $h = @{ Authorization = 'Bearer ' + (Get-Token 'https://api.fabric.microsoft.com'); 'Content-Type' = 'application/json' }
    $json = if ($null -ne $Body) { $Body | ConvertTo-Json -Depth 30 -Compress } else { $null }
    $uri = if ($Path -match '^https://') { $Path } else { "https://api.fabric.microsoft.com/v1/$Path" }
    $resp = Invoke-WebRequest -Method $Method -Uri $uri -Headers $h -Body $json -UseBasicParsing
    if ($resp.StatusCode -eq 202) {
        do { Start-Sleep 3; $op = Invoke-RestMethod -Uri $resp.Headers['Location'] -Headers $h -UseBasicParsing } while ($op.status -in 'NotStarted', 'Running')
        if ($op.status -ne 'Succeeded') { throw "Fabric operation $($op.status): $($op.error.errorCode) $($op.error.message)" }
        return
    }
    if ($resp.Content) { $resp.Content | ConvertFrom-Json }
}
# Every row of a Fabric list call, following the continuation links
function Get-FabList([string]$Path) {
    $page = Invoke-Fab GET $Path $null
    $page.value
    while ($page.continuationUri) { $page = Invoke-Fab GET $page.continuationUri $null; $page.value }
}
function Invoke-Pbi([string]$Method, [string]$Path, $Body) {
    $h = @{ Authorization = 'Bearer ' + (Get-Token 'https://analysis.windows.net/powerbi/api'); 'Content-Type' = 'application/json' }
    $json = if ($null -ne $Body) { $Body | ConvertTo-Json -Depth 10 -Compress } else { $null }
    Invoke-RestMethod -Method $Method -Uri "https://api.powerbi.com/v1.0/myorg/$Path" -Headers $h -Body $json -UseBasicParsing
}
# Definition parts from every file under $Dir, skipping local-only files
function Get-Parts([string]$Dir) {
    $base = (Get-Item -LiteralPath $Dir).FullName.TrimEnd('\')
    Get-ChildItem -LiteralPath $base -Recurse -File -Force | Where-Object {
        -not ($_.FullName.Substring($base.Length + 1).Split('\') | Where-Object { $_ -in '.pbi', '.platform', 'cache.abf', 'localSettings.json' })
    } | ForEach-Object { @{ path = $_.FullName.Substring($base.Length + 1).Replace('\', '/'); payload = [Convert]::ToBase64String([IO.File]::ReadAllBytes($_.FullName)); payloadType = 'InlineBase64' } }
}
# Id of the ExampleClient folder at the top of the workspace; creates the folder if it is missing
function Get-FolderId {
    $folder = Get-FabList "workspaces/$ws/folders?recursive=false" | Where-Object { $_.displayName -eq $folderName } | Select-Object -First 1
    if (-not $folder) {
        $folder = Invoke-Fab POST "workspaces/$ws/folders" @{ displayName = $folderName }
        Write-Host "created folder '$folderName' in $workspaceName"
    }
    $folder.id
}
# The model and the three reports, wherever they are in the workspace
function Get-ExampleClientItems {
    Get-FabList "workspaces/$ws/items" | Where-Object { ($_.type -eq 'SemanticModel' -and $_.displayName -eq $modelName) -or ($_.type -eq 'Report' -and $_.displayName -in $reports) }
}
# Moves an item into the ExampleClient folder unless it is already there
function Move-ToFolder($Item) {
    if ($Item.folderId -ne $folderId) {
        Invoke-Fab POST "workspaces/$ws/items/$($Item.id)/move" @{ targetFolderId = $folderId } | Out-Null
        "moved $($Item.type) '$($Item.displayName)' into $folderName"
    }
}
function Publish-Item([string]$Kind, [string]$Type, [string]$Name, [string]$Dir, [string]$Description) {
    $parts = @(Get-Parts $Dir)
    $existing = Get-FabList "workspaces/$ws/items?type=$Type" | Where-Object { $_.displayName -eq $Name }
    if ($existing) {
        Invoke-Fab POST "workspaces/$ws/$Kind/$($existing.id)/updateDefinition" @{ definition = @{ parts = $parts } } | Out-Null
        "updated $Kind '$Name' ($($existing.id))"
        Move-ToFolder $existing
    }
    else {
        Invoke-Fab POST "workspaces/$ws/$Kind" @{ displayName = $Name; description = $Description; folderId = $folderId; definition = @{ parts = $parts } } | Out-Null
        "created $Kind '$Name' in $folderName"
    }
}

$ws = ((Invoke-Pbi GET 'groups?$top=5000' $null).value | Where-Object { $_.name -eq $workspaceName }).id
if (-not $ws) { throw "Workspace $workspaceName not found" }
$folderId = Get-FolderId

if ($Step -in 'all', 'folder') {
    Get-ExampleClientItems | ForEach-Object { Move-ToFolder $_ }
}

if ($Step -in 'all', 'model') {
    Publish-Item 'semanticModels' 'SemanticModel' $modelName "$root\$modelName.SemanticModel" 'Example Client field execution: Salesforce history to 15 Sep 2026 plus FIELD (client 508321) from 16 Sep 2026, with Salesforce image recognition'
}
$modelId = ((Invoke-Fab GET "workspaces/$ws/semanticModels" $null).value | Where-Object { $_.displayName -eq $modelName }).id

if ($Step -in 'all', 'refresh') {
    Invoke-Pbi POST "groups/$ws/datasets/$modelId/refreshes" @{ notifyOption = 'NoNotification' } | Out-Null
    do { Start-Sleep 20; $r = (Invoke-Pbi GET "groups/$ws/datasets/$modelId/refreshes?`$top=1" $null).value[0] } while ($r.status -eq 'Unknown')
    "refresh: $($r.status) $($r.startTime) -> $($r.endTime)"
    if ($r.serviceExceptionJson) { $r.serviceExceptionJson }
}

if ($Step -in 'all', 'reports') {
    foreach ($name in $reports | Where-Object { -not $Only -or $_ -in $Only }) {
        # The dashboard report carries a byPath link for Desktop; the service needs a byConnection link to the published model
        $tmp = Join-Path $env:TEMP "example_client-publish-$([guid]::NewGuid().ToString('N').Substring(0, 8))"
        Copy-Item -LiteralPath "$root\$name.Report" -Destination $tmp -Recurse
        $pbir = [ordered]@{
            '$schema' = 'https://developer.microsoft.com/json-schemas/fabric/item/report/definitionProperties/2.0.0/schema.json'
            version = '4.0'
            datasetReference = @{ byConnection = @{ connectionString = "Data Source=`"powerbi://api.powerbi.com/v1.0/myorg/$workspaceName`";initial catalog=`"$modelName`";integrated security=ClaimsToken;semanticmodelid=$modelId" } }
        } | ConvertTo-Json -Depth 5
        [IO.File]::WriteAllText("$tmp\definition.pbir", $pbir, (New-Object System.Text.UTF8Encoding $false))
        try { Publish-Item 'reports' 'Report' $name $tmp "Example Client report on the $modelName model" } finally { Remove-Item $tmp -Recurse -Force }
    }
}

if ($Step -in 'all', 'schedule') {
    Invoke-Pbi PATCH "groups/$ws/datasets/$modelId/refreshSchedule" @{ value = @{ enabled = $true; days = @('Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'); times = @('04:00'); localTimeZoneId = 'GMT Standard Time'; notifyOption = 'MailOnFailure' } } | Out-Null
    $s = Invoke-Pbi GET "groups/$ws/datasets/$modelId/refreshSchedule" $null
    "schedule: enabled=$($s.enabled) times=$($s.times -join ',') tz=$($s.localTimeZoneId) notify=$($s.notifyOption)"
}
foreach ($item in Get-ExampleClientItems | Sort-Object type, displayName) {
    $where = if ($item.folderId -eq $folderId) { "$workspaceName > $folderName" } else { "$workspaceName, outside the $folderName folder" }
    $link = if ($item.type -eq 'Report') { ": https://app.powerbi.com/groups/$ws/reports/$($item.id)" } else { '' }
    "$($item.type) '$($item.displayName)' in $where$link"
}
