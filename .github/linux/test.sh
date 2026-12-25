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
