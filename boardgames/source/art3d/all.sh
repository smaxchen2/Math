cd /home/user/r3d/art; export OUT=/home/user/r3d/fin DENS=${DENS:-1} THIN=${THIN:-.85}
for k in ${@:-zhaoyun lvbu zhugeliang guanyu zhangfei caocao zhouyu sunshangxiang tang xing mo fei guo}; do ../v/bin/python cast.py $k ${SP:-40} 800 2>&1 | grep "build\|Error"; done
echo finished
