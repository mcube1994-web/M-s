from PIL import Image, ImageDraw, ImageFilter
import os, math

os.makedirs("assets", exist_ok=True)
S = 1024
im = Image.new("RGB", (S, S), (7, 11, 27))
px = im.load()
for y in range(S):
    for x in range(S):
        dx, dy = (x-S*0.5)/(S*0.8), (y-S*0.48)/(S*0.8)
        glow = max(0, 1-math.sqrt(dx*dx+dy*dy))
        px[x,y] = (int(7+5*glow), int(11+20*glow), int(27+50*glow))
# soft blue/purple halo
glow = Image.new("RGBA", (S,S), (0,0,0,0))
gd = ImageDraw.Draw(glow)
gd.ellipse((150,150,874,874), fill=(0,140,255,65))
glow = glow.filter(ImageFilter.GaussianBlur(90))
im = Image.alpha_composite(im.convert("RGBA"), glow)
d = ImageDraw.Draw(im)
# luminous rounded-square frame
d.rounded_rectangle((112,112,912,912), radius=190, outline=(67,183,255,220), width=22)
d.rounded_rectangle((145,145,879,879), radius=165, outline=(135,91,255,100), width=8)
# stylized pulse / lightning glyph
d.polygon([(555,220),(330,555),(478,555),(420,800),(700,440),(545,440)], fill=(235,247,255,255))
d.line([(555,220),(330,555),(478,555),(420,800)], fill=(70,190,255,255), width=16)
# bottom label using default scalable font
try:
    from PIL import ImageFont
    font = ImageFont.truetype("/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf", 92)
except:
    font = ImageFont.load_default()
label = "PULSE10"
bbox = d.textbbox((0,0), label, font=font)
d.text(((S-(bbox[2]-bbox[0]))/2, 820), label, font=font, fill=(232,242,255,255), stroke_width=1)
im.convert("RGB").save("assets/icon.png", quality=95)
# foreground icon with transparent background for Android adaptive icon
fg = Image.new("RGBA",(S,S),(0,0,0,0))
fd = ImageDraw.Draw(fg)
fd.polygon([(555,180),(290,555),(465,555),(400,850),(735,410),(555,410)], fill=(240,248,255,255))
fd.line([(555,180),(290,555),(465,555),(400,850)], fill=(68,185,255,255), width=18)
fg.save("assets/adaptive-icon.png")
