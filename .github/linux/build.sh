set -euo pipefail
node source.cjs
v=$(cat version)
base=CutRiot-$v-linux-x64
mkdir out
get(){
 curl -fsSL --retry 3 "$1" -o "$2"
 echo "$3  $2" | sha256sum -c -
}
get https://github.com/CutRiot/cutriot-updates/releases/download/v2.0.0-alpha.1/CutRiot-linux-x64.tar.gz preview.tar.gz 2f28aa8f0b5c322002e2bc2d220114a946e6ecdcee00582a5eaf451aade3e3a3
tar -xzf preview.tar.gz
python3 - <<'PY'
import zipfile,io,pathlib
d=pathlib.Path('setup.exe').read_bytes()
z=zipfile.ZipFile(io.BytesIO(d[:d.find(b'PK\x05\x06')+22]))
pathlib.Path('input.html').write_bytes(z.read('Assets/index.html'))
for n in ['ggml-base.en-q5_1.bin','Speech-licenses.txt']:
 pathlib.Path('CutRiot/resources/Speech/'+n).write_bytes(z.read('Speech/'+n))
PY
node prepare.cjs
app=CutRiot/resources/app
cp editor.html package.json trust.json main.cjs monitor.cjs updates.cjs speech.cjs preload.cjs "$app/"
for f in "$app"/*.cjs;do node --check "$f";done
convert "$app/icon.png" -resize 512x512 -gravity center -background none -extent 512x512 cutriot.png
cat > cutriot.desktop <<'EOF'
[Desktop Entry]
Type=Application
Name=CutRiot
Exec=cutriot
Icon=cutriot
Categories=AudioVideo;Video;AudioVideoEditing;
Terminal=false
EOF
mkdir -p root/opt root/usr/{bin,share/{applications,pixmaps}}
mv CutRiot root/opt/
cp cutriot.desktop root/usr/share/applications/
cp cutriot.png root/usr/share/pixmaps/
ln -s /opt/CutRiot/CutRiot root/usr/bin/cutriot
printf '#!/bin/sh\ncd /opt/CutRiot || exit 1\nexec ./electron "$@"\n' > root/opt/CutRiot/CutRiot
chmod 755 root/opt/CutRiot/CutRiot
mkdir root/DEBIAN
cat > root/DEBIAN/control <<EOF
Package: cutriot
Version: $v~beta1
Architecture: amd64
Maintainer: CutRiot
Depends: libgtk-3-0, libnss3, libasound2 | libasound2t64, libgbm1, libxss1, libatk-bridge2.0-0, libdrm2, pulseaudio-utils
Description: CutRiot video editor for Linux (preview)
EOF
dpkg-deb --root-owner-group -Zzstd -z3 --build root "out/$base.deb"
mkdir -p rpm/{BUILD,BUILDROOT,RPMS,SOURCES,SPECS,SRPMS}
cat > linux.spec <<EOF
Name: cutriot
Version: $v
Release: 0.beta1
Summary: CutRiot video editor for Linux (preview)
License: LicenseRef-Proprietary
Requires: gtk3, nss, alsa-lib, mesa-libgbm, pulseaudio-utils
AutoReqProv: no
%global __os_install_post %{nil}
%global _build_id_links none
%description
CutRiot desktop video editor
%install
mkdir -p %{buildroot}
cp -a "$PWD/root/opt" "$PWD/root/usr" %{buildroot}/
%files
/opt/CutRiot
/usr/bin/cutriot
/usr/share/applications/cutriot.desktop
/usr/share/pixmaps/cutriot.png
EOF
rpmbuild -bb --define "_topdir $PWD/rpm" linux.spec
cp rpm/RPMS/x86_64/*.rpm "out/$base.rpm"
get https://github.com/AppImage/appimagetool/releases/download/continuous/appimagetool-x86_64.AppImage tool e8c1169c4af66c3184d7ee110713d4be04befe671fa358e2c1591ee840553b03
get https://github.com/AppImage/type2-runtime/releases/download/continuous/runtime-x86_64 runtime 617aa77314d57c8b8e4fae9c3f0b35af7b30d5529cb69e98f64f92510ed98a46
chmod +x tool
mkdir AppDir
cp cutriot.desktop cutriot.png AppDir/
cp -a root/opt/CutRiot AppDir/bin
printf '#!/bin/sh\ncd "$(dirname "$0")/bin" || exit 1\nexec ./electron "$@"\n' > AppDir/AppRun
chmod +x AppDir/AppRun
ARCH=x86_64 ./tool --appimage-extract-and-run --runtime-file runtime AppDir "out/$base.AppImage"
dpkg-deb -I "out/$base.deb"
rpm -qip "out/$base.rpm"
(cd out && sha256sum CutRiot-* > SHA256SUMS.txt)
bash test.sh
