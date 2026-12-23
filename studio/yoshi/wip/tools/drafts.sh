# the whole film as a motion draft, in parts side by side: bash drafts.sh [step]
cd /tmp/claude-0/s/884205124916/scratchpad; export S=$PWD KIT=$PWD/yl; n=${1:-2}; rm -rf move
j(){ for r in "$@"; do node move.mjs $r || echo FAIL $r; done; }
j "yoshi1 $n 0 210" "yoshi6 $n 0 60"  >d1.log 2>&1 &
j "yoshi1 $n 210 420" "yoshi3 $n 90 180" "yoshi5 $n" "yoshi6 $n 60 110" >d2.log 2>&1 &
j "yoshi1 $n 420 640" "yoshi3 $n 180 290" "yoshi6 $n 110 160" >d3.log 2>&1 &
j "yoshi2 $n" "yoshi3 $n 290 410" "yoshi3 $n 0 90" "yoshi4 $n" >d4.log 2>&1 &
wait; grep -h "FAIL\|rror" d[1-4].log; echo ALL
