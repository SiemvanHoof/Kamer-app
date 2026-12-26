# Loopt alle schermen langs. Start eerst: python3 -m http.server 8123
import json,sys,time,re
from playwright.sync_api import sync_playwright
U='http://127.0.0.1:8123/'
def weer(r):
    import datetime as D
    n=D.datetime.now().replace(minute=0); h=[(n.replace(hour=0)+D.timedelta(hours=i)).strftime('%Y-%m-%dT%H:00') for i in range(168)]; d=[(n+D.timedelta(days=i)).strftime('%Y-%m-%d') for i in range(7)]
    r.fulfill(json=dict(current=dict(temperature_2m=3.6,apparent_temperature=0.8,weather_code=2),hourly=dict(time=h,temperature_2m=[3+(i%7)/2 for i in range(168)],precipitation_probability=[10]*168),daily=dict(time=d,temperature_2m_max=[4]*7,temperature_2m_min=[-1]*7,weather_code=[3]*7)),headers={'Access-Control-Allow-Origin':'*'})
def nr(i): return dict(id=f'nr{i}',uri=f'spotify:track:nr{i}',name=['Laatste trein','Neon op nat asfalt','Driehoog <b>x</b>','Raam open'][i%4]+('' if i<4 else f' {i}'),duration_ms=200000+i*1000,artists=[dict(name=['Halve Maan','Kade 9'][i%2])],album=dict(images=[]),type='track')
st=dict(speelt=True,calls=[],actief=True)
def spot(r):
    q=r.request;u=q.url.split('/v1')[1];st['calls'].append(q.method+' '+u); H={'Access-Control-Allow-Origin':'*','Access-Control-Allow-Headers':'*','Access-Control-Allow-Methods':'*'}
    if q.method=='OPTIONS': return r.fulfill(status=204,headers=H)
    J=lambda x:r.fulfill(json=x,headers=H)
    if u.startswith('/me/player?') and q.method=='GET': return J(dict(item=nr(0),is_playing=st['speelt'],progress_ms=70000,device=dict(name='Tab A9+',volume_percent=55,supports_volume=True),shuffle_state=False,repeat_state='off'))
    if 'recently' in u: return J(dict(items=[dict(track=nr(i),played_at=time.strftime('%Y-%m-%dT%H:%M:%SZ',time.gmtime(time.time()-i*240))) for i in range(12)]))
    if u.startswith('/me/playlists'): return J(dict(items=[dict(id=f'p{i}',uri=f'spotify:playlist:p{i}',name=f'Lijst {i}',owner=dict(display_name='Siem'),images=[]) for i in range(7)]))
    if '/items' in u: return J(dict(items=[dict(item=nr(i)) for i in range(20)]))
    if u.startswith('/me/tracks'): return J(dict(items=[dict(track=nr(i)) for i in range(20)]))
    if '/queue' in u and q.method=='GET': return J(dict(queue=[nr(i) for i in range(1,8)]))
    if '/top/artists' in u: return J(dict(items=[dict(name=f'Artiest {i}',images=[]) for i in range(5)]))
    if '/top/tracks' in u: return J(dict(items=[nr(i) for i in range(5)]))
    if '/search' in u: return J(dict(tracks=dict(items=[nr(i) for i in range(10)])))
    if 'devices' in u: return J(dict(devices=[dict(id='d1',name='Tab A9+',type='Tablet',is_active=True)]))
    if 'contains' in u: return J([True])
    if '/pause' in u:
        if st['actief']: st['speelt']=False
        else: st['actief']=True; return r.fulfill(status=404,json={},headers=H)
    if u.endswith('/play'): st['speelt']=True
    r.fulfill(status=204,headers=H)
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome') if False else p.chromium.launch(); c=b.new_context(viewport=dict(width=1280,height=800),has_touch=True); g=c.new_page(); err=[]
    g.on('pageerror',lambda e:err.append('PAGE '+str(e)[:300])); g.on('console',lambda m:m.type=='error' and 'ERR_' not in m.text and '404' not in m.text and err.append(m.text[:300]))
    c.route('https://api.open-meteo.com/**',weer); c.route('https://api.spotify.com/**',spot); c.route('https://accounts.spotify.com/**',lambda r:r.fulfill(json=dict(access_token='a',refresh_token='r2',expires_in=3600),headers={'Access-Control-Allow-Origin':'*'}))
    g.add_init_script("window.fully={}")
    S=lambda n:g.screenshot(path=f'/tmp/s_{n}.png')
    over=lambda n:(lambda r:r and err.append(f'{n} OVERLOOP {r}'))(g.evaluate("""()=>{const o=[];const d=document.querySelector('#scherm');for(const e of d.querySelectorAll('*')){if(e.closest('svg')||e.closest('.rol')&&!e.classList.contains('rol'))continue;const r=e.getBoundingClientRect();if(r.width&&(r.right>1281||r.bottom>801||r.left<-1||r.top<-1)){o.push(e.tagName+'.'+e.className+' '+Math.round(r.right)+','+Math.round(r.bottom)+' '+e.textContent.slice(0,20))}
      if(!e.classList.contains('rol')&&!e.classList.contains('kort')&&(e.classList.contains('kaart')||e.classList.contains('kol')||e.classList.contains('kn')||e.classList.contains('speler'))&&(e.scrollHeight>e.clientHeight+3||e.scrollWidth>e.clientWidth+3))o.push('binnen '+e.className+' '+e.scrollWidth+'/'+e.clientWidth+' '+e.scrollHeight+'/'+e.clientHeight+' '+e.textContent.slice(0,25))}return o.slice(0,4)}"""))
    A=lambda a,x=None,f=False:g.locator(f'[data-a="{a}"]'+(f'[data-x="{x}"]' if x is not None else '')).first.click(timeout=4000,force=f)
    g.goto(U); g.wait_for_timeout(800); S('rust'); A('wek1'); g.wait_for_timeout(200); S('welkom')
    g.fill('#wn','Siem')
    for _ in range(2):
        for d in '2468': A('pin',d); g.wait_for_timeout(60)
        g.wait_for_timeout(400)
    S('start'); over('start'); assert g.locator('nav').is_visible()
    # slot dicht, fout, goed
    A('slot'); g.wait_for_timeout(200); assert g.evaluate("document.querySelector('#scherm').inert"); A('wek1')
    for d in '1111': A('pin',d); g.wait_for_timeout(60)
    g.wait_for_timeout(400); assert 'niet goed' in g.inner_text('#pin'); 
    for d in '2468': A('pin',d); g.wait_for_timeout(60)
    g.wait_for_timeout(400); assert not g.evaluate("document.querySelector('#scherm').inert")
    A('ga','darts'); S('darts'); over('darts')
    ids=['x01','cricket','klok','shanghai','bob','dubbels','hoog','halve','killer','een21','golf','bke','enkels','rond','wuit']
    for i in ids:
        A('kiesSpel',i); g.wait_for_timeout(60); over('opzet '+i); S('op_'+i); A('start'); g.wait_for_timeout(150); over(i); S('sp_'+i)
        if i in('x01','hoog','een21','wuit'):
            for k in ('pijl','bord'): A('invoer',k); g.wait_for_timeout(80); over(i+k); S('sp_'+i+k)
            A('invoer','pijl'); A('maal','3'); A('gooi','T20'); g.wait_for_timeout(100); over(i+'na')
            if i=='x01': assert '441' in g.inner_text('.speler.nu'); S('x01_na1')
            A('terugpijl'); 
            if i=='x01': assert '501' in g.inner_text('.speler.nu')
            A('invoer','totaal'); A('typ','8' if i!='wuit' else '1'); A('typ','1'); A('totaal'); g.wait_for_timeout(100); over(i+'tot'); g.locator('[data-a=uitMet]').count() and S('vraag') is None and A('uitMet')
        elif i=='bob': A('bob','1'); g.wait_for_timeout(100); over(i+'na')
        elif i=='shanghai': A('gooi','20'); A('gooi','D20'); g.wait_for_timeout(80); over('sh2'); S('sh2'); A('gooi','T20'); g.wait_for_timeout(1900); S('uitslag'); over('uitslag'); assert 'Shanghai!' in g.inner_text('#scherm'); A('naardarts'); continue
        else: g.locator('.kn.dik[data-a="gooi"], .rooster [data-a="gooi"]').first.click(); g.wait_for_timeout(100); over(i+'na')
        A('weg') ; g.wait_for_timeout(80)
    # computer speelt door
    A('kiesSpel','x01'); A('start'); A('typ','6'); A('typ','0'); A('totaal'); g.wait_for_timeout(8500); t=g.inner_text('#scherm'); assert '441' in t; S('bot'); 
    n0=g.evaluate("JSON.parse(localStorage['kamer.spel']).log"); print('log',n0)
    # herladen: spel blijft
    g.reload(); g.wait_for_timeout(500); A('wek1'); [ (A('pin',d),g.wait_for_timeout(60)) for d in '2468']; g.wait_for_timeout(500); assert g.locator('.speler').count()==2; A('weg')
    A('ga','stats'); 
    for x in ['Overzicht','Pijlen','Uitgooien','Per spel','Records','Potjes']: A('statTab',x); g.wait_for_timeout(60); over(x); S('st_'+x.replace(' ',''))
    A('kijk'); g.wait_for_timeout(80); over('oud potje'); S('oud'); A('naarstats'); A('statPer'); A('statPer'); A('statSt'); g.wait_for_timeout(80); over('filter'); A('statTab','Overzicht')
    # sets, beste van, eigen score, 3 spelers, beurt verbeteren, hele leg uit
    g.evaluate("()=>{const i=JSON.parse(localStorage['kamer.inst']);i.spelers=['Siem','Tim','Papa'];localStorage['kamer.inst']=JSON.stringify(i)}"); g.reload(); g.wait_for_timeout(500); A('wek1'); [ (A('pin',d),g.wait_for_timeout(60)) for d in '2468']; g.wait_for_timeout(500); A('ga','darts'); A('kiesSpel','x01')
    A('kiesOpt','soort:beste'); A('tel','sets:1'); g.fill('[data-i=start]','170'); g.press('[data-i=start]','Tab'); A('kiesBot'); A('kiesMee','1'); A('omhoog','1'); A('omhoog','1'); g.wait_for_timeout(80); over('opzet vol'); S('opzet_vol'); A('start')
    ty=lambda t:([A('typ',d) for d in t],A('totaal'),g.wait_for_timeout(120))
    ty('60'); 
    if g.locator('[data-a=uitMet]').count(): over('dubbelvraag'); S('dubbelvraag'); A('uitMet','0')
    g.wait_for_timeout(2300); ty('26'); 
    if g.locator('[data-a=uitMet]').count(): A('uitMet','0')
    g.wait_for_timeout(2300); g.locator('[data-a=fix]').first.click(); g.wait_for_timeout(80); over('fix'); S('fix'); ty('70'); assert '100' in g.inner_text('.speler.nu'); S('na_fix'); ty('100'); over('uitvraag'); S('uitvraag'); g.locator('[data-a=uitMet]').first.click(); g.wait_for_timeout(100); 
    if g.locator('[data-a=uitDp]').count(): A('uitDp')
    g.wait_for_timeout(200); over('leg uit'); S('leguit'); A('weg')
    A('ga','darts'); A('kiesSpel','x01'); A('kiesMee','2'); A('start'); g.wait_for_timeout(100); over('drie'); S('drie'); A('invoer','bord'); g.wait_for_timeout(80); over('drie bord'); S('driebord'); A('weg'); A('ga','stats')
    A('ga','wekker'); S('wekker'); A('wkNieuw'); A('wkDag','1'); over('wkn'); A('wkBewaar'); A('timer','5'); g.wait_for_timeout(1200); over('wek'); S('wekker2')
    A('ga','agenda'); A('agNieuw'); over('agn'); g.fill('#agw','Training'); A('agBewaar'); over('ag'); S('agenda')
    A('ga','muziek'); S('muz_los'); A('ga','inst')
    for x in ['Algemeen','Darts','Spotify',"Foto's",'Reservekopie']: g.locator('[data-a="instTab"]',has_text=x).click(); g.wait_for_timeout(80); over('inst '+x); S('in_'+x[:5].replace("'",''))
    # alarm over het slot heen
    g.evaluate("""()=>{const d=new Date();localStorage['kamer.wekkers']=JSON.stringify([{id:1,tijd:String(d.getHours()).padStart(2,'0')+':'+String(d.getMinutes()).padStart(2,'0'),dagen:[],naam:'Opstaan',aan:true}])}""")
    g.reload(); g.wait_for_timeout(1800); assert g.locator('#alarm').is_visible(); S('alarm'); A('wakker'); g.wait_for_timeout(1500); assert not g.locator('#alarm').is_visible()
    # beheerlink + spotify
    import base64
    z=base64.urlsafe_b64encode(json.dumps(dict(spotifyId='a'*32,rust=5,onzin=1)).encode()).decode().rstrip('=')
    g.goto(U+'#zet='+z); g.wait_for_timeout(500); i=g.evaluate("JSON.parse(localStorage['kamer.inst'])"); assert i['spotifyId']=='a'*32 and 'onzin' not in i and i['rust']==5 and i['pin']
    g.evaluate("localStorage['kamer.sp.pkce']=JSON.stringify({v:'v',state:'s'});localStorage['kamer.naLogin']=Date.now()"); g.goto(U+'?code=x&state=s'); g.wait_for_timeout(1200); assert g.url==U
    S('m_jou'); over('m_jou')
    for x in ['Zoeken','Bibliotheek','Speelt nu','Statistieken']:
        A('mTab',x); g.wait_for_timeout(700)
        if x=='Zoeken': g.fill('[data-i=zoek]','kade'); g.wait_for_timeout(900)
        over('m_'+x); S('m_'+x.replace(' ',''))
        if x=='Speelt nu': st['actief']=False; A('mp','speel'); g.wait_for_timeout(2200); assert not st['speelt']; assert 'PUT /me/player' in st['calls']; A('appar'); g.wait_for_timeout(300); over('app'); A('appar'); 
    A('jaar','0')
    for k in '012': over('jaar'+k); S('jaar'+k); g.locator('.jaar .kn.mt').click(); g.wait_for_timeout(100)
    A('ga','start'); g.wait_for_timeout(300); over('start mini'); S('start2'); A('ga','darts'); over('darts mini'); A('kiesSpel','x01'); over('opzet mini'); A('start'); g.wait_for_timeout(100); over('x01 mini'); 
    for k in ('pijl','bord','totaal'): A('invoer',k); g.wait_for_timeout(100); over('mini '+k); S('mini_'+k)
    assert '<b>x</b>' not in g.inner_html('#mini')
    # rust na stilte
    g.evaluate("()=>{const i=JSON.parse(localStorage['kamer.inst']);}")
    # klein scherm
    g.set_viewport_size(dict(width=1000,height=600)); g.wait_for_timeout(200); S('klein')
    print('FOUTEN',len(err)); [print(' ',e) for e in err]
    b.close()
with sync_playwright() as p:
    b=p.chromium.launch(); c=b.new_context(viewport=dict(width=1440,height=900)); g=c.new_page(); er=[]; g.on('pageerror',lambda e:er.append(str(e)))
    c.route('https://geocoding-api.open-meteo.com/**',lambda r:r.fulfill(json=dict(results=[dict(name='Eindhoven',latitude=51.4,longitude=5.4)]),headers={'Access-Control-Allow-Origin':'*'}))
    g.goto(U+'beheer.html'); g.fill('[name=spelers]','Siem\nZoë\nSiem'); g.fill('[name=pin]','1357'); g.fill('[name=plaats]','x'); g.check('#mee'); g.uncheck('[data-o=agenda]'); g.click('#maak'); g.wait_for_timeout(500); l=g.inner_text('#uit'); g.screenshot(path='/tmp/s_beheer.png',full_page=True)
    g.goto(l); g.wait_for_timeout(700); i=g.evaluate("JSON.parse(localStorage['kamer.inst'])"); assert i['spelers']==['Siem','Zoë'] and i['plek']['naam']=='Eindhoven' and i['agenda'] is False,i
    g.click('[data-a=wek1]')
    for d in '1357': g.click(f'[data-a=pin][data-x="{d}"]')
    g.wait_for_timeout(500); assert g.locator('nav').is_visible() and g.locator('nav [data-x=agenda]').count()==0
    # vanzelf op slot
    g.evaluate("()=>{const n=Date.now;Date.now=()=>n()+4*6e4}"); g.wait_for_timeout(1500); assert g.evaluate("document.querySelector('#rust').classList.contains('open')&&document.querySelector('#scherm').inert"); print('beheer en slot ok',er); b.close()
