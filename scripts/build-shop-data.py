import json,re,sys
D=json.load(open('/tmp/claude-0/s/307434345204/scratchpad/days.json'))
LT="https://www.latorre.com.gt"; WM="https://www.walmart.com.gt"
def P(id,nombre,cat,tienda,url,pres,pack,unit,price,ver,fecha,nota=""):
    return dict(id=id,nombre=nombre,cat=cat,tienda=tienda,url=url,pres=pres,pack=pack,unit=unit,price=price,ver=ver,fecha=fecha,nota=nota)
V="verificado";E="estimado";R="referencia"
CAT=[
P("pollo","Pechuga de pollo","Carnes y pescado","La Torre",LT+"/carnes-aves-pescados-y-mariscos/pollo/pechugas-de-pollo","Filete Pechuga Pollo Rey bandeja ~1.25 lb",567,"g",50.44,V,"2026-12-13","Peso variable 0.95–1.25 lb; ≈Q40/lb"),
P("tilapia","Filete de tilapia","Carnes y pescado","La Torre",LT+"/carnes-aves-pescados-y-mariscos/pescados-y-mariscos/pescados-y-mariscos-congelados","Filete Tilapia Marea 454 g (congelado)",454,"g",45.35,V,"2026-11-22"),
P("molleja","Mollejas de pollo","Carnes y pescado","La Torre",LT+"/mollejas-pollo-pio-lindo-1-50lb--aprox-bandeja-69877true/p","Mollejas Pío Lindo bandeja ~1.5 lb",680,"g",25.23,V,"2026-10-06","Precio unitario aproximado"),
P("molida","Carne molida magra 95/5","Carnes y pescado","Walmart",WM+"/carne-molida-magra-95carne-5grasa-empacado-1-lb/p","Carne molida magra Don Cristóbal 1 lb",454,"g",45.00,V,"2026-09-20","Precio por libra"),
P("atun","Atún en agua","Carnes y pescado","Walmart",WM+"/abarrotes/enlatados-y-conservas/atun-y-pescado","Atún Calvo en agua, pack 3 latas (426 g)",3,"lata",32.00,V,"2026-11-09","Lata de 142 g (el plan decía 170 g)"),
P("sardina","Sardinas en salsa de tomate","Carnes y pescado","Walmart",WM+"/abarrotes/enlatados-y-conservas/atun-y-pescado","Sardinas Calvo en tomate 155 g",1,"lata",6.00,V,"2026-11-09","En oferta (antes Q7.40). Lata de 155 g (el plan decía 425 g)"),
P("huevo","Huevos","Lácteos y huevos","Walmart",WM+"/lacteos/huevo/blanco","Huevo Granjazul blanco grande, 60 uds",60,"ud",82.50,V,"2026-12-13","≈Q16.5/docena. Claras = 1 huevo cada una"),
P("cottage","Queso cottage","Lácteos y huevos","Walmart",WM+"/queso-dos-pinos-cottage-310gr/p","Queso cottage Dos Pinos 310 g",310,"g",25.00,V,"2026-12-13"),
P("qfresco","Queso fresco","Lácteos y huevos","Walmart",WM+"/lacteos/queso/queso-fresco","Queso Trebolac tipo fresco 350 g",350,"g",29.25,V,"2026-11-09"),
P("avena","Avena en hojuelas","Granos y cereales","Walmart",WM+"/avena-en-hojuelas-quaker-mosh-1200-g-5-1-6-4-8-3-3/p","Avena Quaker en hojuelas 1200 g",1200,"g",30.00,V,"2026-12-13"),
P("arroz","Arroz blanco","Granos y cereales","Walmart",WM+"/abarrotes/arroz-frijol-y-semillas","Arroz Molinero blanco 1000 g",1000,"g",18.75,V,"2026-12-09"),
P("arrozi","Arroz integral","Granos y cereales","Walmart",WM+"/abarrotes/arroz-frijol-y-semillas","Arroz Gallo Dorado precocido integral 1000 g",1000,"g",20.50,V,"2026-12-09"),
P("frijol","Frijol negro (seco)","Granos y cereales","Walmart",WM+"/abarrotes/arroz-frijol-y-semillas","Frijoles Great Value negros 400 g",400,"g",8.00,V,"2026-12-09","1 taza cocida ≈ 65 g en seco"),
P("tortilla","Tortillas de maíz","Granos y cereales","Walmart",WM+"/tortilla-tortiamigos-de-maiz-14-undidades-390gr/p","Tortillas Tortiamigos 14 uds (390 g)",14,"ud",7.25,V,"2026-09-24"),
P("nestum","Nestum de maíz","Granos y cereales","La Torre",LT+"/cereal-infantil-avena-nestum-3504/p","Nestum 500 g (precio del plan, sin versión de maíz encontrada)",500,"g",28.00,E,"2026-12-13","No se encontró precio de Nestum de maíz en línea"),
P("brocoli","Brócoli","Verduras y frutas","La Torre",LT+"/frutas-verduras-y-complementos/verduras-y-complementos/brocoli-coliflor-y-otras-coles","Brócoli, unidad ~0.85–1.7 lb",578,"g",11.42,V,"2026-12-13","Precio unitario aproximado"),
P("zana","Zanahoria","Verduras y frutas","La Torre",LT+"/frutas-verduras-y-complementos/verduras-y-complementos","Zanahoria 1 lb",454,"g",4.49,V,"2026-12-13"),
P("espinaca","Espinaca fresca","Verduras y frutas","La Torre",LT+"/frutas-verduras-y-complementos/verduras-y-complementos/lechuga-espinaca-y-hojas-verdes","Espinaca Alta Gracia bolsa 226 g",226,"g",8.90,V,"2026-12-13","En oferta (antes Q13.25)"),
P("aguacate","Aguacate Hass","Verduras y frutas","La Torre",LT+"/frutas-verduras-y-complementos/verduras-y-complementos","Aguacate Hass La Carreta red 5 uds",5,"ud",27.25,V,"2026-12-13"),
P("limon","Limón","Verduras y frutas","La Torre",LT+"/frutas-verduras-y-complementos?page=4","Limón Persa 1 ud",1,"ud",1.80,V,"2026-11-15"),
P("camote","Camote (papa dulce)","Verduras y frutas","La Torre",LT+"/frutas-verduras-y-complementos/verduras-y-complementos/papa-camote-y-otros-tuberculos","Papa dulce, precio unitario aproximado (~1 lb)",454,"g",11.92,V,"2026-11-05","Peso supuesto 1 lb por unidad"),
P("pepino","Pepino","Verduras y frutas","La Torre",LT+"/frutas-verduras-y-complementos?page=4","Pepino Shalom bandeja 3 uds",3,"ud",11.80,V,"2026-11-15"),
P("ejote","Ejotes","Verduras y frutas","La Torre",LT+"/frutas-verduras-y-complementos/verduras-y-complementos","Ejote francés Multifresh bandeja",227,"g",14.75,V,"2026-12-13","Peso de bandeja supuesto (227 g)"),
P("tomate","Tomate","Verduras y frutas","La Torre",LT+"/frutas-verduras-y-complementos/verduras-y-complementos/tomate-pepino-y-alcachofa","Tomate ciruelo La Carreta red 3 lb",1361,"g",18.35,V,"2026-12-13","En otra consulta apareció a Q22.75. 1 ud ≈ 150 g"),
P("cebolla","Cebolla blanca","Verduras y frutas","La Torre",LT+"/frutas-verduras-y-complementos/verduras-y-complementos","Cebolla blanca, 1 ud (~0.45 lb)",1,"ud",4.98,V,"2026-12-13","Precio unitario aproximado"),
P("pimiento","Pimiento","Verduras y frutas","La Torre",LT+"/frutas-verduras-y-complementos/verduras-y-complementos","Chile pimiento, 1 ud (~0.4 lb)",1,"ud",3.97,V,"2026-12-13"),
P("papa","Papa","Verduras y frutas","La Torre",LT+"/frutas-verduras-y-complementos?page=4","Papa pequeña red 2 lb",907,"g",14.75,V,"2026-11-15"),
P("lechuga","Lechuga romana","Verduras y frutas","La Torre",LT+"/frutas-verduras-y-complementos/verduras-y-complementos/lechuga-espinaca-y-hojas-verdes","Lechuga romana hidropónica Junachik 1 ud",1,"ud",9.95,V,"2026-12-13"),
P("banano","Banano","Verduras y frutas","La Torre",LT+"/banano-6-unidades-98857true/p","Banano (precio del plan: Q8/docena)",12,"ud",8.00,E,"2026-12-13","No se pudo abrir la página del producto"),
P("ajo","Ajo","Verduras y frutas","La Torre",LT+"/frutas-verduras-y-complementos","Ajo, 1 cabeza (~10 dientes)",10,"diente",3.00,E,"2026-12-13","Precio del plan, no encontrado en línea"),
P("jengibre","Jengibre fresco","Verduras y frutas","La Torre",LT+"/frutas-verduras-y-complementos","Jengibre, raíz ~50 g",50,"g",3.00,E,"2026-12-13","Precio del plan, no encontrado en línea"),
P("mani","Cacahuates sin sal","Despensa","Walmart",WM+"/mani-great-value-sin-sal-454-g-0/p","Maní Great Value sin sal 454 g",454,"g",31.00,V,"2026-12-13"),
P("oliva","Aceite de oliva extra virgen","Despensa","Walmart",WM+"/abarrotes/aceites-de-cocina/aceite-de-oliva","Aceite de oliva Great Value EV 502 ml",502,"ml",36.25,V,"2026-11-26","Precio regular; en oferta Q18.13"),
P("soya","Salsa de soya","Despensa","Walmart",WM+"/abarrotes/salsa-aderezos-y-vinagre","Salsa Ina soya 355 ml",355,"ml",12.85,V,"2026-11-20","No es versión bajo sodio"),
P("mostaza","Mostaza","Despensa","Walmart",WM+"/abarrotes/salsa-aderezos-y-vinagre","Mostaza Hellmann's 190 g",190,"g",7.50,V,"2026-11-20","En oferta (antes Q10.00). No es Dijon"),
P("canela","Canela molida","Despensa","La Torre",LT+"/abarrotes/sal-especias-y-condimentos/canela","Canela molida Juanitas 80 g",80,"g",15.10,V,"2026-12-13"),
P("spraycoco","Aceite de coco en spray","Despensa","Walmart",WM+"/abarrotes/aceites-de-cocina/aceite-spray","Aceite de coco Great Value aerosol 141 g",141,"g",44.99,V,"2026-12-13","1 aplicación ≈ 2 g"),
P("spraycan","Aceite en spray (canola)","Despensa","Walmart",WM+"/abarrotes/aceites-de-cocina/aceite-spray","Aceite canola Great Value aerosol 227 g",227,"g",35.00,V,"2026-12-13","1 aplicación ≈ 2 g"),
P("curcuma","Cúrcuma en polvo","Despensa","La Torre",LT+"/abarrotes/sal-especias-y-condimentos/especias-varias?page=2","Cúrcuma, frasco ~40 g",40,"g",15.00,E,"2026-12-13","Precio del plan, no encontrado en línea"),
P("miel","Miel de abeja","Despensa","Walmart",WM+"/abarrotes","Miel de abeja pura 220 ml",220,"ml",18.00,E,"2026-12-13","Precio del plan, no encontrado en línea"),
P("proteina","Proteína Black Bear","Suplementos","Tu proveedor","","Bote 30 servicios",30,"scoop",300.00,R,"2026-12-13","Precio de referencia tuyo; no se vende en súper"),
P("creatina","Creatina monohidrato","Suplementos","Tu proveedor","","Bote 200 g",200,"g",100.00,R,"2026-12-13","Precio de referencia tuyo; no se vende en súper"),
]
FR={'½':.5,'¼':.25,'¾':.75}
def parse(q):
    s=q.strip().lower()
    if s=='pizca': return (1,'pizca')
    if s=='spray': return (1,'spray')
    m=re.match(r'^([½¼¾]|\d+(?:[.,]\d+)?)\s*([a-záéíóúñ]*)',s)
    if not m: sys.exit("no parse: "+q)
    n=FR.get(m.group(1)) or float(m.group(1).replace(',','.'))
    return (n,m.group(2) or 'ud')
def mk(id,f=None,**kw):
    return (id,kw)
# nombre -> (id, conversión)
MAP={
"Black Bear Proteína":("proteina",{"scoop":1}),
"Nestum de maíz":("nestum",{"g":1}),
"Creatina monohidrato":("creatina",{"g":1}),
"Agua fría":(None,{}),
"Avena Quaker en hojuelas":("avena",{"g":1}),"Avena Quaker (licuada)":("avena",{"g":1}),
"Claras de huevo":("huevo",{"ud":1}),"Huevos enteros":("huevo",{"ud":1}),"Huevos duros":("huevo",{"ud":1}),
"Banano maduro":("banano",{"ud":1}),"Banano muy maduro":("banano",{"ud":1}),
"Canela molida":("canela",{"g":1}),"Canela molida (opcional)":("canela",{"pizca":0.3}),
"Cacahuates tostados sin sal":("mani",{"g":1}),"Cacahuates tostados":("mani",{"g":1}),
"Pechuga de pollo":("pollo",{"g":1}),"Arroz blanco crudo":("arroz",{"g":1}),"Arroz integral crudo":("arrozi",{"g":1}),
"Brócoli fresco":("brocoli",{"g":1}),"Zanahoria":("zana",{"g":1}),
"Salsa soya bajo sodio":("soya",{"ml":1}),"Aceite de oliva":("oliva",{"ml":1}),
"Ajo":("ajo",{"dientes":1}),"Ajo picado":("ajo",{"dientes":1}),"Ajo laminado":("ajo",{"dientes":1}),
"Filete de tilapia":("tilapia",{"g":1}),"Espinaca fresca":("espinaca",{"g":1}),
"Aguacate":("aguacate",{"ud":1}),"Cúrcuma en polvo":("curcuma",{"cdita":2}),"Cúrcuma":("curcuma",{"cdita":2}),
"Limón":("limon",{"ud":1}),"Queso cottage bajo en grasa":("cottage",{"g":1}),"Queso cottage":("cottage",{"g":1}),
"Miel de abeja pura":("miel",{"ml":1}),"Miel de abeja":("miel",{"ml":1}),
"Camote (batata)":("camote",{"g":1}),"Jengibre fresco rallado":("jengibre",{"cm":5}),
"Atún en agua 170g":("atun",{"lata":1}),"Pepino":("pepino",{"ud":1}),
"Mostaza Dijon":("mostaza",{"ml":1}),"Ejotes frescos":("ejote",{"g":1}),
"Tomate":("tomate",{"ud":150}),"Tomate mediano":("tomate",{"ud":150}),"Tomate mediano (chirmol)":("tomate",{"ud":150}),
"Cebolla blanca":("cebolla",{"ud":1}),"Cebolla blanca (chirmol)":("cebolla",{"ud":1}),"Cebolla":("cebolla",{"ud":1}),
"Aceite de coco":("spraycoco",{"spray":2}),
"Papa mediana":("papa",{"g":1}),"Lechuga romana":("lechuga",{"ud":1}),
"Queso fresco guatemalteco":("qfresco",{"g":1}),"Mollejas de pollo":("molleja",{"g":1}),
"Carne molida magra de res":("molida",{"g":1}),
"Frijoles negros cocidos":("frijol",{"taza":65,"g":0.4}),
"Pimiento rojo":("pimiento",{"ud":1}),
"Aceite":("spraycan",{"ml":0.92,"spray":2}),
"Sardinas en salsa tomate 425g":("sardina",{"lata":1}),"Tortillas de maíz":("tortilla",{"ud":1}),
}
ids={c['id'] for c in CAT}
used=set();days=[]
for d in D:
    meals=[]
    for m in d['meals']:
        ings=[]
        for i in m['ings']:
            pid,conv=MAP[i['n']]
            if pid is None: continue
            n,u=parse(i['q'])
            if u=='ud grande': u='ud'
            if u not in conv: sys.exit(f"unidad {u} no mapeada para {i['n']} ({i['q']})")
            assert pid in ids,pid
            base=round(n*conv[u],3); used.add(pid)
            ings.append(dict(n=i['n'],q=i['q'],id=pid,b=base))
        meals.append(dict(t=m['time'],i=m['icon'],n=m['name'],kcal=m['kcal'],prot=m['prot'],carb=m['carb'],ings=ings))
    days.append(dict(name=d['name'],type=d['dtype'],kcal=d['kcal'],prot=d['prot'],meals=meals))
unused=[c['id'] for c in CAT if c['id'] not in used]
print("catalogo",len(CAT),"usados",len(used),"sin uso",unused)
json.dump(dict(generado="2026-12-13",catalog=[c for c in CAT if c['id'] in used],days=days),open('src/shopData.json','w'),ensure_ascii=False,separators=(',',':'))
