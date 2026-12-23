cd /tmp/claude-0/s/884205124916/scratchpad; export S=$PWD KIT=$PWD/yl
(for r in "yoshi1 $1 0 210" "yoshi2 $1 0 110"; do node clash.mjs $r;done >k1.log 2>&1)&
(for r in "yoshi1 $1 210 420" "yoshi4 $1 0 63"  "yoshi5 $1" "yoshi6 $1 0 75"; do node clash.mjs $r;done >k2.log 2>&1)&
(for r in "yoshi1 $1 420 640" "yoshi4 $1 63 200" "yoshi6 $1 75 160" "yoshi2 $1 110 230"; do node clash.mjs $r;done >k3.log 2>&1)&
(for r in "yoshi3 $1 0 205" "yoshi3 $1 205 420"; do node clash.mjs $r;done >k4.log 2>&1)&
wait; cat k[1-4].log
