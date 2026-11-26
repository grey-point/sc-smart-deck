# Button Studio v2.1.9 / SC Smart Deck v0.2.43 safe local package builder.
# No installation or profile modification. Uses Python standard library and the adjacent adapter.
Add-Type -AssemblyName System.Windows.Forms
function Select-File($title, $filter) {
    $dlg = New-Object System.Windows.Forms.OpenFileDialog
    $dlg.Title = $title
    $dlg.Filter = $filter
    $dlg.CheckFileExists = $true
    if ($dlg.ShowDialog() -ne [System.Windows.Forms.DialogResult]::OK) { throw 'Selection cancelled.' }
    return $dlg.FileName
}
try {
    $original = Select-File 'Select your existing SC Smart Deck plugin v0.2.43' 'Stream Deck Plugin (*.streamDeckPlugin)|*.streamDeckPlugin'
    $transfer = Select-File 'Select the file exported by Button Studio v2.1.9' 'Studio Transfer ZIP (*.zip)|*.zip'
    $output = Join-Path ([Environment]::GetFolderPath('Desktop')) 'SC-Smart-Deck-v0.2.43.5-Button-Studio.streamDeckPlugin'
    $script = Join-Path $PSScriptRoot 'apply_button_studio.py'
    if (Get-Command py -ErrorAction SilentlyContinue) { & py -3 $script --plugin $original --studio $transfer --out $output }
    elseif (Get-Command python -ErrorAction SilentlyContinue) { & python $script --plugin $original --studio $transfer --out $output }
    else { throw 'Python 3.10 or newer is required for this local bridge. Install Python, then rerun the builder.' }
    if ($LASTEXITCODE -ne 0) { throw 'The plugin package could not be built. See the error above.' }
    Write-Host "Package created: $output"
    Write-Host 'Back up your current Stream Deck profile and plugin before installing the new package.'
    Write-Host 'Open the package on your own Windows PC to request installation in Stream Deck.'
} catch { Write-Host "ERROR: $($_.Exception.Message)" -ForegroundColor Red }
Read-Host 'Press Enter to close'
