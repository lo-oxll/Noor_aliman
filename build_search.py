"""يبني search.json (فهرس العناوين للبحث الشامل). التشغيل من جذر المشروع."""
import json,re
out=[]
for x in json.load(open('duas/index.json',encoding='utf-8')):
    out.append(['زيارة' if x['c']=='z' else 'الصحيفة السجادية' if x['c']=='s' else 'دعاء', ('#/ziyarat/' if x['c']=='z' else '#/sahifa/' if x['c']=='s' else '#/duas/')+x['id'], x['t'], ''])
for part,lab in (('khutab','خطبة'),('kutub','كتاب')):
    for n,t,_ in json.load(open(f'nahj/{part}.json',encoding='utf-8')):
        out.append(['نهج البلاغة', f'#/nahj/{part}/{n}', f'{lab} {n}: {t}', ''])
for b in json.load(open('ghurar/index.json',encoding='utf-8')):
    out.append(['غرر الحكم', f"#/ghurar/{b['id']}", b['title'], b['sec']])
for s in json.load(open('mafatih/index.json',encoding='utf-8')):
    for hid,ht in s['h']:
        out.append(['مفاتيح الجنان', f"#/mafatih/{s['id']}/{hid}", re.sub(r'\s+',' ',ht), s['t'][:40]])
for x in json.load(open('quran/index.json',encoding='utf-8')):
    out.append(['القرآن الكريم', f"#/quran/{x['n']}", f"سورة {x['t']}", f"{x['c']} آية"])
try:
    for x in json.load(open('diya/index.json',encoding='utf-8')):
        out.append(['ضياء الصالحين', f"#/diya/{x['id']}", x['t'], x.get('g','')])
    for x in json.load(open('tib/index.json',encoding='utf-8')):
        out.append(['طب المعصومين', f"#/tib/{x['id']}", x['t'], x.get('g','')])
except FileNotFoundError:
    pass
for key, name, desc in (('bihar', 'بحار الأنوار', 'بحار الأنوار للعلامة المجلسي'), ('kafi', 'الكافي', 'الكافي للكليني'),
                        ('tahdhib', 'تهذيب الأحكام', 'تهذيب الأحكام للطوسي'), ('istibsar', 'الاستبصار', 'الاستبصار للطوسي'),
                        ('faqih', 'من لا يحضره الفقيه', 'من لا يحضره الفقيه للصدوق'), ('ahlam', 'تفسير الأحلام', 'تفسير الأحلام من مصادر شيعية')):
    try:  # كتب كبيرة: المجموعات فقط (بحث العناوين التفصيلي داخل القسم نفسه)
        idx = json.load(open(f'{key}/index.json', encoding='utf-8'))
    except FileNotFoundError:
        continue
    out.append([name, f'#/{key}', desc, ''])
    seen = []
    for x in idx:
        v = x['g'].split(' › ')[0]
        if v not in seen:
            seen.append(v)
            out.append([name, f'#/{key}/v/{len(seen)}', v, name])
json.dump(out,open('search.json','w',encoding='utf-8'),ensure_ascii=False,separators=(',',':'))
print(len(out))
