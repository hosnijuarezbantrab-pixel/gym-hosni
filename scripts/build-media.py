# Genera public/media/*.webp (animación de 2 posiciones con personas reales) desde free-exercise-db (dominio público, Unlicense).
# Uso: python3 -I scripts/build-media.py <ruta free-exercise-db> <App.jsx> <salida>
import sys,re,json,os,unicodedata
from PIL import Image
src,app,out=sys.argv[1:4]
def norm(s):return unicodedata.normalize("NFD",s.lower()).encode("ascii","ignore").decode()
def slug(s):return re.sub(r"[^a-z0-9]+","-",norm(s)).strip("-")
T=open(app,encoding="utf8").read()
names=set()
for m in re.finditer(r'mk\("([^"]+)"',T):names.add(m.group(1).replace(" ★","").strip())
for m in re.finditer(r'\{n:"([^"]+)",e:"[^"]*",img:null',T):names.add(m.group(1))
R=[(r"band pull|elevaciones con banda","Band_Pull_Apart"),(r"rotacion externa","External_Rotation_with_Band"),(r"shoulder cars","Arm_Circles"),
(r"dead hang","Scapular_Pull-Up"),(r"dead bug","Dead_Bug"),(r"rotacion de tronco","Pallof_Press_With_Rotation"),(r"pallof","Pallof_Press"),
(r"vacuum","Stomach_Vacuum"),(r"plancha lateral","Side_Bridge"),(r"plancha|plank","Plank"),(r"cable crunch","Cable_Crunch"),
(r"declinado","Decline_Crunch"),(r"crunch con peso","Weighted_Crunches"),(r"goblet","Goblet_Squat"),(r"hack squat","Hack_Squat"),
(r"step-up","Dumbbell_Step_Ups"),(r"lunge","Dumbbell_Lunges"),(r"split squat","Split_Squat_with_Dumbbells"),(r"leg press","Leg_Press"),
(r"smith machine squat","Smith_Machine_Squat"),(r"good morning|buenos dias","Good_Morning"),(r"rdl mancuernas|stiff","Stiff-Legged_Dumbbell_Deadlift"),
(r"rdl","Romanian_Deadlift"),(r"deadlift|peso muerto","Barbell_Deadlift"),(r"hip thrust","Barbell_Hip_Thrust"),(r"glute bridge","Barbell_Glute_Bridge"),
(r"glute kickback","Glute_Kickback"),(r"leg curl de pie","Standing_Leg_Curl"),(r"leg curl","Lying_Leg_Curls"),
(r"calf raise sentado|seated calf","Seated_Calf_Raise"),(r"donkey","Donkey_Calf_Raises"),(r"calf raise en escalon|calf raise con disco|standing calf","Standing_Calf_Raises"),
(r"dominada","Wide-Grip_Lat_Pulldown"),(r"supino","Underhand_Cable_Pulldowns"),(r"unilateral","One_Arm_Lat_Pulldown"),(r"v-bar|neutro","V-Bar_Pulldown"),
(r"pulldown","Wide-Grip_Lat_Pulldown"),(r"rear delt fly","Cable_Rear_Delt_Fly"),(r"rear delt|pajaro|reverse fly","Seated_Bent-Over_Rear_Delt_Raise"),
(r"chest-supported|remo en w|remo inclinado","Dumbbell_Incline_Row"),(r"remo invertido","Inverted_Row"),(r"remo en maquina","Seated_Cable_Rows"),
(r"single-arm row|remo mancuerna","One-Arm_Dumbbell_Row"),(r"fly low|cable fly","Incline_Cable_Flye"),(r"apertura inclinada","Incline_Dumbbell_Flyes"),
(r"apertura plana","Dumbbell_Flyes"),(r"inclinado en maquina","Leverage_Incline_Chest_Press"),(r"inclinado mancuernas|inclinado con mancuernas","Incline_Dumbbell_Press"),
(r"smith incline|inclinado smith","Smith_Machine_Incline_Bench_Press"),(r"arnold","Arnold_Dumbbell_Press"),(r"hombros mancuernas","Dumbbell_Shoulder_Press"),
(r"shoulder press","Smith_Machine_Overhead_Shoulder_Press"),(r"face pull","Face_Pull"),(r"cable lateral","Cable_Seated_Lateral_Raise"),(r"lateral","Side_Lateral_Raise"),
(r"pushdown","Triceps_Pushdown_-_Rope_Attachment"),(r"overhead extension","Cable_Rope_Overhead_Triceps_Extension"),(r"skullcrusher barra ez","EZ-Bar_Skullcrusher"),
(r"skull","Lying_Triceps_Press"),(r"kickback de triceps","Tricep_Dumbbell_Kickback"),(r"hammer","Cable_Hammer_Curls_-_Rope_Attachment"),
(r"preacher","Machine_Preacher_Curls"),(r"cable curl","Standing_Biceps_Cable_Curl"),(r"curl","Dumbbell_Alternate_Bicep_Curl")]
os.makedirs(out,exist_ok=True)
man={};miss=[];made={}
def build(folder):
    if folder in made:return made[folder]
    d=os.path.join(src,"exercises",folder)
    a,b=[Image.open(os.path.join(d,f"{i}.jpg")).convert("RGB") for i in (0,1)]
    w=400;h=round(a.height*w/a.width)
    a=a.resize((w,h),Image.LANCZOS);b=b.resize((w,h),Image.LANCZOS)
    fr=[];du=[]
    def hold(im,ms):fr.append(im);du.append(ms)
    hold(a,900)
    for i in range(1,6):fr.append(Image.blend(a,b,i/6));du.append(90)
    hold(b,900)
    for i in range(1,6):fr.append(Image.blend(b,a,i/6));du.append(90)
    fn=folder.lower().replace("_","-")+".webp"
    fr[0].save(os.path.join(out,fn),save_all=True,append_images=fr[1:],duration=du,loop=0,quality=55,method=6)
    made[folder]=fn;return fn
for n in sorted(names):
    k=norm(n)
    for rx,folder in R:
        if re.search(rx,k):
            if not os.path.isdir(os.path.join(src,"exercises",folder)):print("FALTA carpeta",folder,"para",n);break
            man[slug(n)]=build(folder);break
    else:miss.append(n)
json.dump(man,open(os.path.join(out,"manifest.json"),"w"),indent=0,sort_keys=True)
tot=sum(os.path.getsize(os.path.join(out,f)) for f in os.listdir(out))
print(len(names),"nombres;",len(man),"con persona real;",len(made),"archivos;",round(tot/1024),"KB")
print("sin foto real (quedan con animación):",miss)
