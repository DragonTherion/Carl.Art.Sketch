Get-ChildItem -Path 'd:\Descargas\Carl.Art.Sketch' -Recurse -File |
  Where-Object { $_.FullName -notmatch 'effect_holo|node_modules' } |
  Select-Object @{n='Path';e={$_.FullName.Replace('d:\Descargas\Carl.Art.Sketch\','')}}, Length |
  Format-Table -AutoSize | Out-String -Width 200
