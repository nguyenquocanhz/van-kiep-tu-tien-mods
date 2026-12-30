# Dựng và ký APK bằng Android SDK, không cần Gradle. Chạy: pwsh apk\dung.ps1
$ErrorActionPreference = 'Stop'; $PSNativeCommandUseErrorActionPreference = $true
Set-Location $PSScriptRoot
$ban='1.14'; $so=16
$mods = 'tram_canh_gioi', 'tang_phuc', 'tro_ly_tu_tien', 'gia_toc', 'giao_luu', 'thien_dao' # thư mục trong mods\ được nhúng sẵn, theo thứ tự nạp
$sdk = $env:ANDROID_HOME ? $env:ANDROID_HOME : "$env:LOCALAPPDATA\Android\Sdk"
$bt = "$sdk\build-tools\35.0.0"; $jar = "$sdk\platforms\android-35\android.jar"
$b = "$env:TEMP\vankiep-apk"; $apk = "VanKiepTuTien-web-$ban.apk"
if (Test-Path $b) { Remove-Item -Recurse -Force $b }
New-Item -ItemType Directory "$b\lop", "$b\dex", "$b\assets" | Out-Null

$goi = foreach ($m in $mods) {
  $goc = (Resolve-Path "..\mods\$m").Path; $files = [ordered]@{}
  foreach ($f in Get-ChildItem -Recurse -File $goc | Sort-Object FullName) {
    if ($f.Extension -notin '.js', '.yaml', '.yml', '.css', '.csv', '.json', '.md', '.txt') { throw "Chưa nhúng được tệp không phải chữ: $($f.FullName)" }
    $files[$f.FullName.Substring($goc.Length + 1).Replace('\', '/')] = [IO.File]::ReadAllText($f.FullName)
  }
  $lay = { param($k) if ($files['mod.yaml'] -match "(?m)^${k}:\s*(.+?)\s*$") { $Matches[1] } else { throw "$m thiếu $k trong mod.yaml" } }
  $ma = [Convert]::ToHexString([Security.Cryptography.SHA256]::HashData([Text.Encoding]::UTF8.GetBytes(($files | ConvertTo-Json -Compress)))).Substring(0, 16)
  [ordered]@{ id = & $lay id; name = & $lay name; version = & $lay version; ma = $ma; files = $files }
}
$json = ConvertTo-Json @($goi) -Depth 5 -Compress -EscapeHandling EscapeHtml
[IO.File]::WriteAllText("$b\assets\nap.html", [IO.File]::ReadAllText("$PSScriptRoot\nap\nap.html").Replace('type="application/json">[]<', "type=`"application/json`">$json<"))

& "$bt\aapt2" compile --dir res -o "$b\res.zip"
& "$bt\aapt2" link -o "$b\tho.apk" -I $jar -A "$b\assets" --manifest AndroidManifest.xml --min-sdk-version 26 --target-sdk-version 34 --version-code $so --version-name $ban "$b\res.zip"
javac -encoding UTF-8 -source 11 -target 11 -Xlint:-options -cp $jar -d "$b\lop" src\vn\vankiep\web\MainActivity.java
& "$bt\d8.bat" --release --min-api 26 --lib $jar --output "$b\dex" (Get-ChildItem -Recurse "$b\lop" -Filter *.class).FullName
jar -uf "$b\tho.apk" -C "$b\dex" classes.dex
& "$bt\zipalign" -f 4 "$b\tho.apk" "$b\can.apk"

# Khóa ký tạo một lần; giữ lại thư mục khoa để bản sau cài đè được mà không mất save
if (-not (Test-Path khoa\ky.jks)) {
  New-Item -ItemType Directory -Force khoa | Out-Null
  $mk = -join ((1..32) | ForEach-Object { '{0:x}' -f (Get-Random -Maximum 16) })
  Set-Content khoa\matkhau.txt $mk -NoNewline
  keytool -genkeypair -keystore khoa\ky.jks -storepass:file khoa\matkhau.txt -alias app -keyalg RSA -keysize 3072 -validity 20000 -dname 'CN=Van Kiep Web'
}
& "$bt\apksigner.bat" sign --ks khoa\ky.jks --ks-pass file:khoa\matkhau.txt --out $apk "$b\can.apk"
Remove-Item -Force "$apk.idsig" -ErrorAction Ignore
& "$bt\apksigner.bat" verify --verbose $apk
