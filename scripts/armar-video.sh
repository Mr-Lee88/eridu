#!/bin/sh
# Arma el MP4 narrado a partir de lo que ya existe:
#   public/narracion/NN.mp3   la voz de cada escena
#   public/video/NN.jpg       la pantalla de esa escena
#
# Cada imagen dura exactamente lo que dura su voz, más un respiro. No hay que
# cuadrar nada a mano: la duración se lee del propio MP3.
#
#   sh scripts/armar-video.sh            → public/video/eridu.mp4
#
# Requiere ffmpeg. Si no está: winget install Gyan.FFmpeg

set -eu

RAIZ=$(cd "$(dirname "$0")/.." && pwd)

# ffmpeg es un binario de Windows: una ruta como /c/Users le llega como
# C:/c/Users y no encuentra nada. Las listas de concat llevan ruta de Windows.
aWin() { printf "%s" "$1" | sed -E "s|^/([a-zA-Z])/|\1:/|"; }
VOZ="$RAIZ/public/narracion"
IMG="$RAIZ/public/video"
TMP="$IMG/.tmp"
SALIDA="${SALIDA:-$IMG/eridu.mp4}"
RESPIRO=1.6

command -v ffmpeg >/dev/null 2>&1 || {
  echo "Falta ffmpeg. Instálelo con:  winget install Gyan.FFmpeg" >&2
  exit 1
}

rm -rf "$TMP"; mkdir -p "$TMP"

listaVideo="$TMP/video.txt"
listaAudio="$TMP/audio.txt"
: > "$listaVideo"
: > "$listaAudio"

n=0
total=0
while [ "$n" -lt 14 ]; do
  nn=$(printf "%02d" "$n")
  mp3="$VOZ/$nn.mp3"
  jpg="$IMG/$nn.jpg"

  [ -f "$mp3" ] || { echo "Falta $mp3" >&2; exit 1; }
  [ -f "$jpg" ] || { echo "Falta $jpg" >&2; exit 1; }

  # Duración real de la voz, del propio archivo.
  d=$(ffprobe -v error -show_entries format=duration -of csv=p=0 "$mp3")
  dur=$(awk -v a="$d" -v r="$RESPIRO" 'BEGIN{printf "%.3f", a + r}')
  total=$(awk -v t="$total" -v d="$dur" 'BEGIN{printf "%.3f", t + d}')

  printf "file '%s'\nduration %s\n" "$(aWin "$jpg")" "$dur" >> "$listaVideo"

  # Silencio al final de cada pista para que la imagen no cambie mientras
  # todavía se está hablando.
  ffmpeg -v error -y -i "$mp3" -af "apad=pad_dur=$RESPIRO" -c:a libmp3lame -q:a 2 \
    "$TMP/$nn.mp3"
  printf "file '%s'\n" "$(aWin "$TMP/$nn.mp3")" >> "$listaAudio"

  echo "  $nn  voz ${d}s  en pantalla ${dur}s"
  n=$((n + 1))
done

# concat exige repetir el último fotograma o se corta antes de tiempo.
printf "file '%s'\n" "$(aWin "$IMG/13.jpg")" >> "$listaVideo"

echo "Uniendo la voz…"
ffmpeg -v error -y -f concat -safe 0 -i "$listaAudio" \
  -af "loudnorm=I=-16:TP=-1.5:LRA=11" -ar 48000 -c:a aac -b:a 192k "$TMP/voz.m4a"

# ALTO=1080 produce la version para YouTube; por defecto, 720.
ALTO=${ALTO:-720}
FIN=$(awk -v d="$(ffprobe -v error -show_entries format=duration -of csv=p=0 "$TMP/voz.m4a")" \
  'BEGIN{printf "%.3f", d + 1.5}')
ANCHO=$(( ALTO * 16 / 9 ))

echo "Montando el video a ${ANCHO}x${ALTO}…"

# Las capturas son de 800x600: al ampliarlas el texto se ablanda, y un poco de
# realce devuelve el filo de las letras sin que se vea artificial. En 720 no
# hace falta porque casi no hay ampliación.
if [ "$ALTO" -gt 720 ]; then REALCE=",unsharp=5:5:0.7:5:5:0.0"; else REALCE=""; fi

# CRF bajo a propósito: YouTube vuelve a comprimir, y cuanto mejor le llegue el
# original, mejor queda lo que la gente ve. Con pantallas fijas apenas pesa.
ffmpeg -v error -y \
  -f concat -safe 0 -i "$listaVideo" \
  -i "$TMP/voz.m4a" \
  -c:v libx264 -pix_fmt yuv420p -r 30 -preset slow -crf 16 \
  -vf "scale=$ANCHO:$ALTO:force_original_aspect_ratio=decrease:flags=lanczos$REALCE,\
pad=$ANCHO:$ALTO:(ow-iw)/2:(oh-ih)/2:color=0x233831,setsar=1" \
  -af "loudnorm=I=-14:TP=-1.5:LRA=11" -c:a aac -b:a 192k -ac 2 -ar 48000 \
  -t "$FIN" -movflags +faststart \
  "$SALIDA"

rm -rf "$TMP"

echo
echo "Listo: $SALIDA"
ffprobe -v error -show_entries format=duration,size -of default=nw=1 "$SALIDA"
