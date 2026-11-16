B=(0 5.45 14.6 20.9 36.3 48.0 58.4 68.8 74.2 81.5)
w(){ for i in "$@"; do node render.js range ${B[$i]} ${B[$((i+1))]} seg/s$i.mp4 || echo FAIL $i; done; }
w 3 0 6 8 2 > seg/w1.log 2>&1 &
w 4 5 1 7 > seg/w2.log 2>&1 &
wait; echo ALLDONE
