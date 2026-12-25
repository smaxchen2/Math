import sys; from PIL import Image; O='/home/user/r3d/out/'; n=sys.argv[1:]; q=[Image.open(f'{O}{k}.png') for k in n]; W=sum(i.width for i in q); H=max(i.height for i in q); im=Image.new('RGB',(W,H),(196,190,204)); x=0
for i in q: im.paste(i,(x,0),i); x+=i.width
im.save(O+'sheet.png')
