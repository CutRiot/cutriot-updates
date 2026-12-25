set -euo pipefail
pulseaudio --start --exit-idle-time=-1
pactl load-module module-null-sink sink_name=riot
pactl set-default-sink riot
ffmpeg -loglevel error -f lavfi -i sine=frequency=550:duration=4 -ar 16000 -ac 1 tone.wav
cp tone.wav root/opt/CutRiot/resources/Speech/
(cd root/opt/CutRiot/resources/Speech && LD_LIBRARY_PATH=. ./whisper-cli -m ggml-base.en-q5_1.bin -f tone.wav -osrt -of transcript && test -f transcript.srt)
paplay tone.wav &
timeout 2 parec --device=@DEFAULT_MONITOR@ --raw --format=s16le --rate=48000 --channels=2 > monitor.raw || test $? = 124
python3 -c "assert any(open('monitor.raw','rb').read())"
out/*.AppImage --appimage-extract >/dev/null
cmp squashfs-root/bin/resources/app/editor.html editor.html
cat smoke.cjs >> squashfs-root/bin/resources/app/main.cjs
timeout 60 xvfb-run -a squashfs-root/AppRun
pactl load-module module-null-sink sink_name=voice
pactl set-default-sink riot
pactl load-module module-remap-source master=voice.monitor source_name=virtual_microphone
pactl set-default-source virtual_microphone
pactl list short sources
for hz in 440 880;do ffmpeg -loglevel error -f lavfi -i sine=frequency=$hz:duration=55 -ar 48000 -ac 2 "$hz.wav";done
paplay --device=riot 440.wav &
paplay --device=voice 880.wav &
dpkg-deb -x out/*.deb test-deb
cat integration.cjs >> test-deb/opt/CutRiot/resources/app/main.cjs
export TEST_EXPORT="$PWD/native-export.webm"
timeout 90 xvfb-run -a -s '-screen 0 1600x1000x24 +extension RANDR' test-deb/opt/CutRiot/electron --disable-gpu
ffprobe -v error -show_entries stream=codec_type,codec_name "$TEST_EXPORT"
ffmpeg -loglevel error -i "$TEST_EXPORT" -map 0:v:0 -map 0:a:0 -f null -
ffmpeg -loglevel error -i "$TEST_EXPORT" -vn -ac 1 -ar 8000 -f s16le mixed.raw
python3 - <<'PY'
import math,array,cmath
data=array.array('h',open('mixed.raw','rb').read())
for hz in [440,880]:
 wave=[cmath.exp(2j*math.pi*hz*i/8000) for i in range(800)]
 peak=max(abs(sum(a*b for a,b in zip(data[n:n+800],wave)))/800 for n in range(0,len(data),800))
 print(hz,peak)
 assert peak>15, 'Missing audio in export'
PY

