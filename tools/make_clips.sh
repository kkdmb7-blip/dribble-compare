#!/bin/sh
# 정교함 시험용 영상 만들기. 원본: 위키미디어 공용 "Girls football training.webm" (CC BY-SA 4.0)
#   https://commons.wikimedia.org/wiki/File:Girls_football_training.webm
# 만든 영상은 저장소에 넣지 않는다. 기본 폴더: %TEMP%/dribtest (bench.cjs 의 D 와 같게)
set -e
SRC="${1:-Girls_football_training.webm}"
OUT="${2:-$TEMP/dribtest}"
mkdir -p "$OUT"; cd "$OUT"
ffmpeg -y -loglevel error -ss 3.5 -t 4 -i "$SRC" -vf scale=960:540 -an me.webm
ffmpeg -y -loglevel error -ss 5.5 -t 3 -i "$SRC" -vf scale=960:540 -an kick.webm          # 드리블하는 장면
ffmpeg -y -loglevel error -i me.webm -vf "hflip,setpts=PTS/1.5" -an pro.webm
ffmpeg -y -loglevel error -i kick.webm -vf "hflip,setpts=PTS/1.3" -an kickpro.webm
ffmpeg -y -loglevel error -i kick.webm -vf "hflip,setpts=PTS/1.4" -an kfast.webm
ffmpeg -y -loglevel error -i kick.webm -vf "scale=480:270,pad=960:540:240:135" -an ksmall.webm
ffmpeg -y -loglevel error -i kick.webm -vf "setpts='if(lt(T,1.5),T/0.8,1.875+(T-1.5)/1.3)/TB'" -an kwarp.webm
ffmpeg -y -loglevel error -i kick.webm -vf "scale=672:540,pad=960:540:144:0" -an ksq.webm
ffmpeg -y -loglevel error -i kick.webm -vf "scale=320:180,scale=960:540" -b:v 250k -an klow.webm
ffmpeg -y -loglevel error -i kick.webm -vf "rotate=-12*PI/180:fillcolor=black" -an ktilt.webm
ffmpeg -y -loglevel error -ss 6 -t 3 -i "$SRC" -vf scale=960:540 -an other.webm
echo "done: $OUT"
