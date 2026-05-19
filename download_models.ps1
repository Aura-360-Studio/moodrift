$models = @(
    "tiny_face_detector_model-weights_manifest.json",
    "tiny_face_detector_model-shard1",
    "face_expression_model-weights_manifest.json",
    "face_expression_model-shard1"
)

$baseUri = "https://raw.githubusercontent.com/justadudewhohacks/face-api.js/master/weights/"
$destFolder = "public/models"

if (-not (Test-Path $destFolder)) {
    New-Item -ItemType Directory -Force -Path $destFolder
}

foreach ($model in $models) {
    $url = $baseUri + $model
    $dest = Join-Path $destFolder $model
    Write-Host "Downloading $url to $dest..."
    Invoke-WebRequest -Uri $url -OutFile $dest
}

Write-Host "Download completed successfully!"
