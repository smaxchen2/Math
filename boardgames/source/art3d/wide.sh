cd /home/user/r3d/art
export OUT=/home/user/r3d/w DENS=.7 THIN=1.05 WIDE=1.6
for k in ${@:-zhaoyun lvbu zhugeliang guanyu sunshangxiang tang xing fei mo guo caocao zhangfei zhouyu}; do ../v/bin/python cast.py $k 22 520 2>&1 | grep "build\|Error"; done
echo finished
