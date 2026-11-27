'use strict';
(() => {
const STORAGE_KEY='wise_wardrobe_v1';
const SOUND_STORAGE_KEY='wise_wardrobe_click_sound_v1';
const CATEGORIES=[
 ['shortT','반팔 티셔츠','👕','top',0],['longT','긴팔 티셔츠','👕','top',1],['shirt','셔츠','👔','top',1],['blouse','블라우스','👚','top',1],['knit','니트','🧶','top',3],['sweat','맨투맨','👕','top',2],['hoodie','후드티','🧥','top',2],['fleece','플리스 상의','🧶','top',3],
 ['cardigan','가디건','🧥','outer',1],['windbreaker','바람막이','🧥','outer',1],['lightJacket','가벼운 재킷','🧥','outer',2],['trench','트렌치코트','🧥','outer',2],['coat','코트','🧥','outer',3],['shortPadding','숏패딩','🧥','outer',4],['longPadding','롱패딩','🧥','outer',5],
 ['jeans','청바지','👖','bottom',2],['slacks','슬랙스','👖','bottom',2],['cottonPants','면바지','👖','bottom',2],['shorts','반바지','🩳','bottom',0],['skirt','치마','👗','bottom',1],['leggings','레깅스','👖','bottom',1],
 ['scarf','목도리','🧣','accessory',4],['gloves','장갑','🧤','accessory',4],['umbrella','우산','☂️','accessory',0],['hat','모자','🧢','accessory',0],['socks','양말','🧦','inner',1],['underwear','속옷','🩲','inner',1],['dress','원피스','👗','dress',2]
];
const CAT=Object.fromEntries(CATEGORIES.map(([id,name,emoji,role,warmth])=>[id,{id,name,emoji,role,warmth}]));
const PALETTE=[['화이트','#f6f5ef'],['아이보리','#f2e6c8'],['베이지','#d9bc9b'],['브라운','#795441'],['그레이','#999c9e'],['블랙','#25272a'],['네이비','#344a6c'],['블루','#729ad1'],['그린','#60886e'],['민트','#9fcebe'],['핑크','#de9eb7'],['레드','#c45159'],['옐로','#ebd36b'],['퍼플','#9a7db6']];
// Legacy keys (wool, synthetic, blend) remain supported for previously saved wardrobes.
const FABRICS={cotton:'면',poly:'폴리에스터',wool:'울/캐시미어',pureWool:'울',cashmere:'캐시미어',silk:'실크',linen:'린넨',denim:'데님',synthetic:'나일론/기능성',nylon:'나일론',rayon:'레이온/비스코스',spandex:'스판덱스',acrylic:'아크릴',functional:'기능성 원단',blend:'혼방(성분 미등록)',unknown:'잘 모르겠어요'};
const FABRIC_CHOICES=['cotton','poly','pureWool','cashmere','silk','linen','denim','nylon','rayon','spandex','acrylic','functional','unknown'];
function fabricKeys(item){
 const keys=Array.isArray(item?.fabrics)?item.fabrics.filter((k,i,a)=>Object.hasOwn(FABRICS,k)&&a.indexOf(k)===i):[];
 if(keys.length)return keys;
 return item?.type==='umbrella'?[]:[Object.hasOwn(FABRICS,item?.fabric)?item.fabric:'unknown'];
}
function fabricLabel(item){
 if(item?.type==='umbrella')return '의류 소재 선택 없음';
 const keys=fabricKeys(item);
 return keys.length>1?`${keys.map(k=>FABRICS[k]).join(' + ')} 혼방`:FABRICS[keys[0]]||'소재 미상';
}
function hasFabric(item,key){return fabricKeys(item).includes(key)}
function isDelicateFabric(item){return fabricKeys(item).some(k=>['wool','pureWool','cashmere','silk','rayon'].includes(k))}
function isSensitiveFabric(item){return isDelicateFabric(item)||fabricKeys(item).some(k=>['unknown','blend'].includes(k))}
const GROUP_SYMBOLS=[
 {id:'wash',title:'① 세탁 기호',hint:'물세탁 표시를 선택해 주세요.',required:true,options:[['wash30','30°C 물세탁','wash','30'],['wash40','40°C 물세탁','wash','40'],['washGentle','약하게 물세탁','wash','30—'],['hand','손세탁','hand',''],['noWash','물세탁 금지','noWash',''],['washUnknown','모름/표시 없음','unknown','']]},
 {id:'bleach',title:'② 표백 기호',hint:'표시를 모르면 ‘모름’을 선택해도 괜찮아요.',options:[['bleachYes','표백 가능','bleach',''],['bleachOxygen','산소계만 가능','oxygen',''],['bleachNo','표백 금지','noBleach',''],['bleachUnknown','모름/표시 없음','unknown','']]},
 {id:'dry',title:'③ 건조 기호',hint:'건조기·자연건조 중 라벨에 표시된 것을 선택하세요.',options:[['dryLow','건조기 저온','tumble','1'],['dryNormal','건조기 보통','tumble','2'],['noTumble','건조기 금지','noTumble',''],['dryFlat','뉘어서 건조','flat',''],['dryHang','걸어서 건조','hang',''],['dryShade','그늘에 건조','shade',''],['dryUnknown','모름/표시 없음','unknown','']]},
 {id:'iron',title:'④ 다림질 기호',hint:'다림질이 필요하지 않더라도 표시를 확인해 주세요.',options:[['ironLow','저온 다림질','iron','1'],['ironMedium','중온 다림질','iron','2'],['ironHigh','고온 다림질','iron','3'],['noIron','다림질 금지','noIron',''],['ironUnknown','모름/표시 없음','unknown','']]},
 {id:'professional',title:'⑤ 전문 세탁 기호',hint:'드라이클리닝 관련 표시를 선택하세요.',options:[['dryClean','드라이클리닝 가능','dryClean','P'],['noDryClean','드라이클리닝 금지','noDryClean',''],['proUnknown','모름/표시 없음','unknown','']]}
];
const PURPOSE=[['routine','🫧','일반 세탁'],['food','🍝','음식물 얼룩'],['coffee','☕','커피/음료'],['oil','🫒','기름 얼룩'],['makeup','💄','화장품'],['ink','🖊️','잉크'],['blood','🩸','혈액'],['mud','🪴','흙/먼지'],['scorch','🔥','태움/그을림'],['storage','📦','장기간 보관'],['odor','🌬️','냄새/습기']];
const OCCASIONS=[
 ['date','💕','데이트'],['wedding','💐','결혼식'],['funeral','🕊️','장례식'],
 ['school','📚','학교'],['office','💼','회사'],['quick','🚶','잠깐 외출'],
 ['interview','📝','면접'],['meeting','🤝','격식 있는 모임'],['travel','🧳','여행'],
 ['exercise','🏃','운동·산책'],['cafe','☕','카페·쇼핑'],['other','✏️','기타']
];
const CONDITIONS=[['clean','✨','깨끗하고 재사용 가능'],['washable','🫧','오염 있지만 세탁 가능'],['dirty','🦠','세탁해도 제거 어려운 오염·곰팡이'],['torn','🧵','손상 심해 재사용 어려움']];
const UMBRELLA_CONDITIONS=[['separate','🔧','재질별로 분리할 수 있어요'],['bag','☂️','분리하기 어렵지만 종량제봉투에 들어가요'],['large','📏','분리하기 어렵고 종량제봉투에 넣을 수 없어요']];
function disposalConditions(type){return type==='umbrella'?UMBRELLA_CONDITIONS:CONDITIONS;}
let loaded=null;try{loaded=JSON.parse(localStorage.getItem(STORAGE_KEY)||'null')}catch(e){}
const BASIC_TYPES=['socks','underwear'];
const BASIC_DEFAULTS=[
  {id:'wardrobe-basic-socks',type:'socks',name:'',color:4,thick:2,fabric:'unknown',fixed:true},
  {id:'wardrobe-basic-underwear',type:'underwear',name:'',color:4,thick:2,fabric:'unknown',fixed:true}
];
const savedItems=Array.isArray(loaded?.items)?loaded.items.filter(x=>CAT[x.type]&&PALETTE[x.color]):[];
// Previously saved recommendations may contain older, informal sentences.
// Normalize only those generated explanations; preserve the saved garments and metadata.
function politeSavedReason(reason){
 if(typeof reason!=='string')return '';
 const replacements=[
  ['우선했어.','우선했어요.'],['살폈어.','살펴봤어요.'],
  ['고려했어.','고려했어요.'],['골랐어.','골랐어요.'],
  ['필요해.','필요해요.'],['중요해.','중요해요.'],
  ['신경 써야 해.','신경 쓰셔야 해요.'],['유리해.','유리해요.'],
  ['편해.','편해요.'],['좋아.','좋아요.'],
  ['좋겠어.','좋겠어요.'],['추울 수 있어.','추울 수 있어요.'],
  ['추천해!','추천해 드려요!'],['챙겨줘.','챙겨 주세요.'],
  ['확인해 줘.','확인해 주세요.'],['생각해 봐.','고려해 보세요.'],
  ['어려워.','어려워요.'],['않을게.','않을게요.'],
  ['이 일정에 맞는 옷이 없어.','이 일정에 맞는 옷이 없어요.']
 ];
 return replacements.reduce((txt,[before,after])=>txt.replaceAll(before,after),reason);
}
const loadedSavedOutfits=Array.isArray(loaded?.savedOutfits)?loaded.savedOutfits.filter(x=>x&&typeof x.id==='string'&&typeof x.signature==='string'&&x.outfit&&typeof x.outfit==='object').map(x=>({...x,reason:politeSavedReason(x.reason)})):[];
const initialItems=[
  ...savedItems.map(x=>BASIC_TYPES.includes(x.type)?{...x,fixed:true,favorite:false}:{...x,favorite:Boolean(x.favorite)}),
  ...BASIC_DEFAULTS.filter(x=>!savedItems.some(i=>i.type===x.type))
];
function isBasic(item){return BASIC_TYPES.includes(item.type)}
function wardrobeCount(){return state.items.filter(x=>!isBasic(x)).length}
const state={page:'landing',tab:'recommend',items:initialItems,savedOutfits:loadedSavedOutfits,draft:{type:'',color:null,thick:null,fabrics:[],favorite:false},weather:null,manual:{low:'',high:'',rain:''},occasion:loaded?.occasion||'',occasionOther:loaded?.occasionOther||'',rec:null,recHistory:[],recKey:'',hasEverRegistered:Boolean(loaded?.hasEverRegistered||savedItems.some(x=>!BASIC_TYPES.includes(x.type))),closetFormOpen:false,closetReturn:'landing',careStep:1,careItem:null,careSyms:{},purpose:null,careResult:null,careMode:null,careEditingLabels:true,careStain:null,careAge:null,careStorage:null,careStylerDevice:null,careStylerGoal:null,careStylerModel:'',careCompareIds:[],disposeStep:1,disposeItem:null,condition:null,disposeResult:null,toast:null};

// Web Audio synthesizes tiny UI sounds without an external sound file or network request.
// Audio is only started by real user gestures (required on mobile browsers).
let soundEnabled=true;
try{soundEnabled=localStorage.getItem(SOUND_STORAGE_KEY)!=='off'}catch(e){}
let clickAudioContext=null;
let lastSoundAt=-1;
function playClickSound(kind='tap'){
 if(!soundEnabled)return;
 const AudioContextClass=window.AudioContext||window.webkitAudioContext;
 if(!AudioContextClass)return;
 try{
  if(!clickAudioContext)clickAudioContext=new AudioContextClass();
  if(clickAudioContext.state==='suspended')clickAudioContext.resume().catch(()=>{});
  const now=clickAudioContext.currentTime;
  if(now-lastSoundAt<0.045 && kind!=='error' && kind!=='confirm')return;
  lastSoundAt=now;
  const notes=kind==='error'?
   [{hz:520,at:0,len:0.09},{hz:350,at:0.105,len:0.17}]:
   kind==='confirm'?[{hz:660,at:0,len:0.07},{hz:880,at:0.085,len:0.13}]:
   [{hz:kind==='select'?760:kind==='back'?480:620,at:0,len:0.075}];
  for(const note of notes){
   const start=now+note.at;
   const oscillator=clickAudioContext.createOscillator();
   const envelope=clickAudioContext.createGain();
   oscillator.type=kind==='error'?'triangle':'sine';
   oscillator.frequency.setValueAtTime(note.hz,start);
   oscillator.frequency.exponentialRampToValueAtTime(note.hz*(kind==='error'?0.75:0.86),start+note.len);
   envelope.gain.setValueAtTime(0.0001,start);
   envelope.gain.exponentialRampToValueAtTime(kind==='error'?0.027:0.022,start+0.010);
   envelope.gain.exponentialRampToValueAtTime(0.0001,start+note.len);
   oscillator.connect(envelope);
   envelope.connect(clickAudioContext.destination);
   oscillator.start(start);
   oscillator.stop(start+note.len+0.01);
  }
 }catch(e){/* Effects must never interrupt website use. */}
}
let clickHadError=false;

let toastTimer=null;const el=document.getElementById('app');
function safe(s){return String(s??'').replace(/[&<>"']/g,x=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[x]));}
function save(){try{localStorage.setItem(STORAGE_KEY,JSON.stringify({items:state.items,savedOutfits:state.savedOutfits,hasEverRegistered:state.hasEverRegistered,occasion:state.occasion,occasionOther:state.occasionOther}))}catch(e){notify('브라우저 저장이 제한되어 있어요. 현재 화면에서만 옷장을 유지할 수 있습니다.')}}
function notify(t,kind='error'){
 let n=document.getElementById('toast');
 if(!n){n=document.createElement('div');n.id='toast';document.body.appendChild(n)}
 const isError=kind==='error';
 n.setAttribute('role',isError?'alert':'status');
 n.className='toast '+(isError?'toast-error':'toast-success');
 n.textContent=(isError?'⚠️  ':'')+t;
 if(isError){clickHadError=true;playClickSound('error')}
 n.classList.remove('hidden');clearTimeout(toastTimer);
 toastTimer=setTimeout(()=>n.classList.add('hidden'),3800);
}
function category(type){return CAT[type]||CAT.shortT;}
function thicknessLabel(item){return item?.type==='umbrella'?'해당 없음':(['','아주 얇음','얇음','보통','두꺼움','아주 두꺼움'][Number(item?.thick)]||'보통')}
function summary(item){return isBasic(item)?'기본 수납 아이템 · 세부 설정 없이 등록':`${item.favorite?'♥ 즐겨찾기 · ':''}${PALETTE[item.color]?.[0]||''}${item.type==='umbrella'?' · 우산 (두께·의류 소재 미해당)':` · 두께 ${thicknessLabel(item)} · ${fabricLabel(item)}`}`}
function nameOf(item){return isBasic(item)?category(item.type).name:`${PALETTE[item.color]?.[0]||''} ${category(item.type).name}`}
function thumb(item){return `<span class="thumb">${category(item.type).emoji}${isBasic(item)?'':`<span class="dot" style="background:${PALETTE[item.color]?.[1]||'#ddd'}"></span>`}</span>`}
function button(t,act,cls='primary',attrs=''){return `<button type="button" data-act="${act}" class="${cls}" ${attrs}>${t}</button>`}
function header(){
 const actions=state.page==='app'?button(`👚 내 옷장 <span class="gray">${wardrobeCount()}</span>`,'edit','icon-btn'):'';
 const back=state.page==='landing'?'':`<div class="wrap page-back-wrap"><button type="button" class="page-back" data-act="navigate-back" aria-label="이전으로 가기">← 이전으로 가기</button></div>`;
 const soundLabel=soundEnabled?'효과음 끄기':'효과음 켜기';
 const soundButton=`<button type="button" class="sound-toggle" data-act="toggle-sound" aria-label="${soundLabel}" title="${soundLabel}" aria-pressed="${soundEnabled}"><span aria-hidden="true">${soundEnabled?'🔊':'🔇'}</span></button>`;
 return `<header class="wrap topbar"><div class="brand" data-act="home"><span class="brandmark">衣</span> 슬기로운 옷장생활</div><div class="nav-actions">${actions}${soundButton}</div></header>${back}`;
}
function footer(){return `<footer><div class="foottext">슬기로운 옷장생활 · WEAR WISE<br>옷을 더 잘 입고, 더 오래 입는 하루.</div><details><summary>정보 기준과 출처</summary><a href="https://www.iso.org/standard/74401.html" target="_blank" rel="noopener noreferrer">ISO 3758:2023 — 의류 관리 표시 국제표준</a><a href="https://www.ginetex.net/en/care-labelling/" target="_blank" rel="noopener noreferrer">GINETEX — 세탁·관리 표시 원칙</a><a href="https://m.easylaw.go.kr/MOB/CsmInfoRetrieve.laf?ccfNo=2&amp;cciNo=1&amp;cnpClsNo=2&amp;csmSeq=1452" target="_blank" rel="noopener noreferrer">찾기쉬운 생활법령정보 — 폐의류 일반 배출 원칙</a><a href="https://news.seoul.go.kr/env/archives/571542" target="_blank" rel="noopener noreferrer">서울특별시 — 의류수거함 유의사항</a><a href="https://www.wasteguide.or.kr/front/dischargeMethod/dictionaryView.do?niIdx=536" target="_blank" rel="noopener noreferrer">분리의정석 — 일반 의류 배출 기준</a><a href="https://www.wasteguide.or.kr/front/dischargeMethod/dictionaryView.do?niIdx=303" target="_blank" rel="noopener noreferrer">분리의정석 — 우산의 재질별 배출 기준</a><p class="hint">날씨는 사용자가 직접 입력한 최저·최고기온과 날씨를 기준으로 판단하며, 기상정보를 자동으로 수집하지 않습니다. 세탁택의 제조사 지시와 지역별 폐기물 배출 규정이 우선합니다. 이 웹사이트는 공식 재활용 판정·전문 세탁 보증 서비스가 아닙니다.</p></details></footer>`}
function landing(){return `<main class="wrap"><section class="hero"><div><div class="pill">✦ 일상을 가볍게, 옷은 오래</div><h1>슬기로운<br><em>옷장생활</em></h1><p>날씨에 맞는 오늘의 코디부터 내 옷에 맞는 세탁·얼룩 제거·보관과 올바른 폐기까지. 나만의 옷장에서 시작하는 작은 변화.</p><div style="display:flex;gap:12px;align-items:center;margin-top:29px;flex-wrap:wrap">${button('시작하기 →','start')}<span class="hint">등록한 옷은 이 브라우저에 저장돼요</span></div></div><div class="hero-art" aria-hidden="true"><div class="art-orbit"><div class="art-core">🧥</div></div><div class="float-tag float-1">☀️ 오늘은 무엇을 입을까요?</div><div class="float-tag float-2">🫧 세탁택 읽기</div><div class="float-tag float-3">🌱 오래 입는 습관</div></div></section><section class="feature-strip"><div class="feature"><span class="emoji">☁️</span><h3>오늘 옷 추천</h3><p>직접 입력한 최저·최고기온과 외출 목적에 맞춰 옷장 속 코디를 추천해요.</p></div><div class="feature"><span class="emoji">🧺</span><h3>내 옷 관리</h3><p>세탁표시를 저장하고 세탁·얼룩·보관·스타일러·함께 세탁을 안내해 드려요.</p></div><div class="feature"><span class="emoji">♻️</span><h3>옷 폐기</h3><p>오염과 재사용 상태에 따라 배출방법을 안내해요.</p></div></section></main>`}
function garmentSvg(item){
  const type=item.type, c=PALETTE[item.color]?.[1]||'#c4b9ac';
  const dark=['#25272a','#344a6c','#795441'].includes(c);
  const edge=dark?'#e8e1d6':'#786c61';
  const line=`stroke="${edge}" stroke-width="1.35" stroke-opacity=".65" fill="none" stroke-linecap="round" stroke-linejoin="round"`;
  const normal='M26 35L34 31Q42 39 50 31L58 35L61 50L56 57L54 48L54 93Q42 96 30 93L30 48L25 57L20 50Z';
  const tops={
    shortT:'M25 36L34 31Q42 40 50 31L59 36L75 49L66 62L57 53L57 91Q42 96 27 91L27 53L18 62L9 49Z',
    longT:'M25 36L34 31Q42 40 50 31L59 36L72 73L68 94L57 91L60 76L56 54L56 96Q42 99 28 96L28 54L24 76L27 91L16 94L12 73Z',
    blouse:'M25 37Q16 38 13 51L10 75Q13 85 22 80L28 61L26 97Q42 103 58 97L56 61L62 80Q71 85 74 75L71 51Q68 38 58 37L49 31Q42 37 35 31Z',
    shirt:'M24 34L35 30L42 38L49 30L60 34L72 81L68 95L58 92L58 72L56 103L28 103L26 72L26 92L16 95L12 81Z',
    knit:'M26 35L34 31Q42 41 50 31L58 35L71 76L67 96L57 94L58 78L56 99L28 99L26 78L27 94L17 96L13 76Z',
    sweat:'M24 35L34 31Q42 41 50 31L60 35L73 75L67 94L57 91L58 79L57 97L27 97L26 79L27 91L17 94L11 75Z',
    hoodie:'M25 39L34 32Q42 39 50 32L59 39L73 76L67 95L57 92L57 99L27 99L27 92L17 95L11 76Z',
    fleece:'M25 34L34 31Q42 40 50 31L59 34L72 76L68 95L57 92L57 99L27 99L27 92L16 95L12 76Z',
    cardigan:'M24 35L34 31Q42 41 50 31L60 35L73 75L68 94L57 92L56 104L28 104L27 92L16 94L11 75Z',
    windbreaker:'M23 36L34 30Q42 37 50 30L61 36L74 73L68 93L57 90L57 98L27 98L27 90L16 93L10 73Z',
    lightJacket:'M23 36L34 31Q42 37 50 31L61 36L75 76L69 98L57 94L58 102L26 102L27 94L15 98L9 76Z',
    trench:'M23 36L34 31Q42 38 50 31L61 36L74 78L67 102L57 99L60 118L24 118L27 99L17 102L10 78Z',
    coat:'M23 35L34 30Q42 38 50 30L61 35L74 79L68 102L57 99L61 120L23 120L27 99L16 102L10 79Z',
    shortPadding:'M22 38L33 32Q42 42 51 32L62 38L75 74L68 99L56 94L57 105L27 105L28 94L16 99L9 74Z',
    longPadding:'M21 38L33 32Q42 42 51 32L63 38L75 79L69 104L58 100L61 123L23 123L26 100L15 104L9 79Z',
    dress:'M26 36L34 31Q42 40 50 31L58 36L73 55L64 64L58 54L62 82L73 118Q42 126 11 118L22 82L26 54L20 64L11 55Z'
  };
  let shape=tops[type]||normal;
  let detail='';
  if(type==='shortT'||type==='longT')detail=`<path d="M35 33Q42 46 49 33" ${line}/>`;
  if(type==='blouse')detail=`<path d="M35 31L42 46L49 31L53 44L42 53L31 44Z" fill="#fff" fill-opacity=".64" ${line}/><path d="M42 47v45" ${line}/><path d="M36 53q6 7 12 0" ${line}/><circle cx="42" cy="65" r="1.2" fill="${edge}"/><circle cx="42" cy="76" r="1.2" fill="${edge}"/>`;
  if(type==='shirt')detail=`<path d="M34 30L42 40L50 30L53 42L42 52L31 42Z" fill="#fff" fill-opacity=".5" ${line}/><path d="M42 47v52" ${line}/><circle cx="42" cy="64" r="1" fill="${edge}"/><circle cx="42" cy="79" r="1" fill="${edge}"/>`;
  if(type==='knit')detail=`<path d="M32 33Q42 45 52 33M28 89h28M16 89h11M57 89h11" ${line}/>`;
  if(type==='hoodie')detail=`<path d="M32 34Q42 51 52 34L55 23Q42 13 29 23Z" fill="${c}" ${line}/><path d="M32 78h20l-2 12H34Z" fill="#fff" fill-opacity=".14" ${line}/><path d="M39 38v21m6-21v21" ${line}/>`;
  if(type==='sweat')detail=`<path d="M28 88h28M17 88h10M57 88h10M34 33Q42 42 50 33" ${line}/>`;
  if(['fleece','cardigan','windbreaker','lightJacket','trench','coat','shortPadding','longPadding'].includes(type))detail=`<path d="M42 37V${['trench','coat','longPadding'].includes(type)?117:100}" ${line}/>`;
  if(type==='cardigan')detail+=`<path d="M38 35L31 46L40 58M46 35L53 46L44 58" ${line}/><circle cx="42" cy="74" r="1.2" fill="${edge}"/>`;
  if(['trench','coat'].includes(type))detail+=`<path d="M34 30L27 49L42 64L35 48M50 30L57 49L42 64L49 48M26 79H58M42 78v5" ${line}/>`;
  if(type==='trench')detail+=`<path d="M22 82L62 85" stroke="${edge}" stroke-width="3" stroke-opacity=".8"/><path d="M50 82l8 8" ${line}/>`;
  if(['shortPadding','longPadding'].includes(type))detail+=`<path d="M28 54h29M27 71h30M27 87h30${type==='longPadding'?'M24 103h35':''}" ${line}/>`;
  if(type==='windbreaker')detail+=`<path d="M31 33Q42 50 53 33L56 25Q42 17 28 25Z" fill="#fff" fill-opacity=".12" ${line}/>`;
  if(type==='lightJacket')detail+=`<path d="M32 47l-5 13m25-13l5 13M29 84h12M45 84h11" ${line}/>`;
  if(type==='dress')detail+=`<path d="M24 82Q42 87 60 82M34 32Q42 45 50 32" ${line}/>`;
  if(type==='fleece')detail+=`<path d="M28 78h10m8 0h10M32 32Q42 51 52 32" ${line}/>`;
  return `<svg class="garment-drawing" viewBox="0 0 84 130" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
   <path d="M42 17c-4-5-1-12 4-12 4 0 6 4 3 8l-7 6" fill="none" stroke="#9a8b79" stroke-width="2.2" stroke-linecap="round"/>
   <path d="M42 18L15 31Q12 33 16 34H68Q72 33 69 31Z" fill="#c7ab8b" stroke="#99846b" stroke-width="1.4"/>
   <path d="${shape}" fill="${c}" stroke="${edge}" stroke-opacity=".62" stroke-width="1.25" stroke-linejoin="round"/>
   ${detail}</svg>`;
}
function foldedSvg(item){
 const type=item.type,c=PALETTE[item.color]?.[1]||'#b4ada3';const edge='#746f68';
 const shape=type==='shorts'?'M18 12H65L69 48L46 48L42 37L38 48L15 48Z':type==='skirt'?'M26 12H58L70 62Q42 68 14 62Z':type==='leggings'?'M21 9H63L58 73L45 74L42 38L39 74L26 73Z':'M21 9H63L60 73L46 74L42 39L38 74L24 73Z';
 return `<svg class="folded-drawing" viewBox="0 0 84 84" xmlns="http://www.w3.org/2000/svg" aria-hidden="true"><path d="${shape}" fill="${c}" stroke="${edge}" stroke-opacity=".6" stroke-width="1.2"/><path d="M22 19H62" fill="none" stroke="${edge}" stroke-opacity=".55" stroke-width="1.4"/>${type==='jeans'?'<path d="M31 11v13h8l3-7 3 7h8V11M38 32h8" fill="none" stroke="'+edge+'" stroke-opacity=".65"/>':type==='slacks'?'<path d="M33 23L31 66m20-43l2 43" fill="none" stroke="'+edge+'" stroke-opacity=".5"/>':''}</svg>`;
}
function favoriteButton(item){
 if(isBasic(item))return '';
 return `<button type="button" class="favorite-toggle ${item.favorite?'is-favorite':''}" data-act="toggle-favorite" data-id="${safe(item.id)}" aria-label="${safe(nameOf(item))} ${item.favorite?'즐겨찾기 해제':'즐겨찾기 추가'}" aria-pressed="${Boolean(item.favorite)}" title="${item.favorite?'즐겨찾기 해제':'즐겨찾기 추가'}">${item.favorite?'♥':'♡'}</button>`;
}
function wardrobeItem(item,mode){
 const basic=isBasic(item),title=safe(nameOf(item)),detail=safe(summary(item));
 const close=basic?'':`<button type="button" class="scene-delete" data-act="remove-cloth" data-id="${safe(item.id)}" aria-label="${title} 삭제" title="옷장에서 삭제">×</button>`;
 const heart=favoriteButton(item);
 if(mode==='hang')return `<div class="hanging-item ${item.favorite?'marked':''}" title="${title} · ${detail}">${close}${heart}${garmentSvg(item)}<span class="scene-item-name">${title}</span><span class="scene-item-sub">두께 ${safe(thicknessLabel(item))}</span></div>`;
 if(mode==='fold')return `<div class="folded-item ${item.favorite?'marked':''}" title="${title} · ${detail}">${close}${heart}${foldedSvg(item)}<span class="scene-item-name">${title}</span><span class="scene-item-sub">두께 ${safe(thicknessLabel(item))}</span></div>`;
 return `<div class="drawer-item ${item.favorite?'marked':''}" title="${title}">${close}${heart}<span class="drawer-emoji">${category(item.type).emoji}</span><span class="scene-item-name">${title}</span>${basic||item.type==='umbrella'?'':`<span class="scene-item-sub">두께 ${safe(thicknessLabel(item))}</span>`}</div>`;
}
function wardrobeChoice(item,mode,selectedId){
 const chosen=item.id===selectedId;
 const type=category(item.type);
 const label=safe(nameOf(item));
 const desc=isBasic(item)?'기본 수납':item.type==='umbrella'?'우산 · 두께 선택 없음':`두께 ${safe(thicknessLabel(item))}`;
 const visual=mode==='hang'?garmentSvg(item):mode==='fold'?foldedSvg(item):`<span class="drawer-emoji">${type.emoji}</span>`;
 const sizeClass=mode==='hang'?'hanging-item':mode==='fold'?'folded-item':'drawer-item';
 return `<button type="button" class="${sizeClass} scene-choice ${chosen?'is-chosen':''}" data-act="select-item" data-id="${safe(item.id)}" aria-label="${label}${isBasic(item)?'':' · '+desc}" aria-pressed="${chosen}" title="${label} · ${safe(summary(item))}">
  ${visual}<span class="scene-item-name">${label}</span><span class="scene-item-sub">${desc}</span>${chosen?'<span class="scene-choice-check" aria-hidden="true">✓</span>':''}
 </button>`;
}
function wardrobeScene(selectMode=false, selectedId=null){
  const priority=(a,b)=>Number(Boolean(b.favorite))-Number(Boolean(a.favorite));
  // Umbrellas are disposed of through material/size rules rather than laundry-label care.
  const eligible=state.items.filter(i=>!selectMode||state.tab!=='care'||i.type!=='umbrella');
  const hang=eligible.filter(i=>['top','outer','dress'].includes(category(i.type).role)).sort(priority);
  const fold=eligible.filter(i=>category(i.type).role==='bottom').sort(priority);
  const extras=eligible.filter(i=>['inner','accessory'].includes(category(i.type).role)).sort(priority);
  const view=(item,mode)=>selectMode?wardrobeChoice(item,mode,selectedId):wardrobeItem(item,mode);
  return `<div class="wardrobe-scene ${selectMode?'selection-scene':''}" aria-label="${selectMode?'옷 그림을 직접 눌러 선택하는 옷장':'내가 등록한 옷이 걸려 있고 접혀 있는 옷장'}">
      <div class="wardrobe-plaque">${selectMode?'CLOSET PICKER · 옷을 눌러 선택해 주세요':'MY LITTLE WARDROBE · 나의 옷장'}</div>
      <div class="wardrobe-inside">
        <div class="wardrobe-rail-space"><div class="rail-rod" aria-hidden="true"></div>
          <div class="rail-items">${hang.length?hang.map(i=>view(i,'hang')).join(''):'<div class="scene-placeholder">👕<br>등록된 상의·겉옷이 없어요</div>'}</div>
        </div>
        <div class="wood-shelf" aria-hidden="true"></div>
        <div class="wardrobe-fold-space"><span class="shelf-label">접어둔 하의</span>
          <div class="fold-items">${fold.length?fold.map(i=>view(i,'fold')).join(''):'<div class="fold-placeholder">👖 등록된 하의가 없어요</div>'}</div>
        </div>
        <div class="wood-shelf" aria-hidden="true"></div>
        <div class="wardrobe-drawer"><span class="drawer-label">기본 수납 · 소품</span><div class="drawer-items">${extras.map(i=>view(i,'drawer')).join('')}</div></div>
      </div>
      <div class="wardrobe-feet" aria-hidden="true"><span></span><span></span></div>
    </div>`;
}
function closet(){
  const count=wardrobeCount(),d=state.draft;
  const typeGroup={top:'상의',outer:'겉옷',bottom:'하의',dress:'원피스',accessory:'소품'};
  const colorOptions=PALETTE.map(([name,hex],index)=>`<button type="button" class="color-choice" data-act="pick-color" data-val="${index}" aria-pressed="${d.color===index}"><span class="color-dot" style="background:${hex}"></span><span>${name}</span></button>`).join('');
  const thickOptions=['아주 얇음','얇음','보통','두꺼움','아주 두꺼움'].map((name,index)=>`<button type="button" class="thickness-choice" data-act="pick-thick" data-val="${index+1}" aria-pressed="${d.thick===index+1}"><span class="thickness-number">0${index+1}</span>${name}</button>`).join('');
  const chosenFabrics=Array.isArray(d.fabrics)?d.fabrics:[];
  const fabricOptions=FABRIC_CHOICES.map(k=>`<button type="button" class="fabric-choice" data-act="pick-fabric" data-val="${k}" aria-pressed="${chosenFabrics.includes(k)}">${FABRICS[k]}</button>`).join('');
  const isUmbrella=d.type==='umbrella';
  // Both the initial registration flow and additional-item flow keep the saved wardrobe
  // beneath the form. Adding one item must NOT navigate away from the registration flow.
  const savedWardrobe=`<section class="surface pad scene-aside" id="saved-wardrobe" aria-label="저장된 내 옷장">
    <div class="closet-title-row"><h2 class="section-title" style="margin:0">저장된 내 옷장</h2><span class="count-pill">${count}벌 · ♥ ${state.items.filter(x=>x.favorite&&!isBasic(x)).length}</span></div>
    <p class="closet-intro">옷을 한 벌씩 추가하면 아래 옷장에 계속 쌓여요. 상의는 옷걸이에, 하의는 선반에 저장되고 의류의 두께도 표시돼요.</p>
    ${wardrobeScene()}
    <div class="closet-bottom"><span class="hint">${count?'원하는 만큼 옷을 더 넣은 뒤, 준비가 되면 계속해 주세요.':'먼저 옷을 한 벌 이상 추가해 주세요. 양말과 속옷은 기본 수납돼 있어요.'}</span>${button('옷장 저장하고 계속 →','closet-done','primary',count?'':'disabled')}</div>
    <p class="hint">* 옷장은 현재 브라우저에 자동 저장돼요. 다른 기기·브라우저와는 동기화되지 않아요.</p>
  </section>`;
  if(state.closetFormOpen){
   return `<main class="wrap wardrobe-entry"><section class="page-heading"><span class="eyebrow">MY WARDROBE · ${count?'옷장 채우는 중':'STEP 01'}</span><h1>${count?'옷장을 더 채워볼까요?':'먼저, 옷장을 채워볼까요?'}</h1><p class="subtext">옷을 원하는 만큼 연달아 등록할 수 있어요. 등록할 때마다 아래 옷장에 저장되고, 다 담았을 때 <b>‘옷장 저장하고 계속’</b>을 누르면 다음 화면으로 이동해요.</p></section>
    <section class="surface pad" id="clothes-entry-form"><div class="closet-title-row"><h2 class="section-title" style="margin:0">👕 옷 한 벌 등록하기</h2><span class="count-pill">${count}벌 등록</span></div><p class="subtext" style="margin:12px 0 20px">옷의 종류와 색상을 고르고, 의류는 두께·소재도 선택해 주세요. 여러 소재를 선택하면 혼방으로 저장돼요.</p>
     <div class="form-stack">
      <div><label for="cl-type" class="label">① 옷 종류</label><select id="cl-type" class="field" required><option value="" ${!d.type?'selected':''}>옷 종류를 선택해 주세요</option>${['top','outer','bottom','dress','accessory'].map(group=>`<optgroup label="${typeGroup[group]}">${CATEGORIES.filter(x=>x[3]===group).map(x=>`<option value="${x[0]}" ${d.type===x[0]?'selected':''}>${x[2]} ${x[1]}</option>`).join('')}</optgroup>`).join('')}</select><p class="hint">🧦 양말과 🩲 속옷은 따로 등록하지 않아도 돼요. <b>필수 항목은 직접 선택해 주세요.</b></p></div>
      <div><div class="label">② 자주 입는 옷인가요?</div><button type="button" class="favorite-choice ${d.favorite?'chosen':''}" data-act="pick-favorite" aria-pressed="${Boolean(d.favorite)}"><span class="heart-glyph">${d.favorite?'♥':'♡'}</span><span>${d.favorite?'즐겨찾기에 추가할게요':'자주 입는 옷으로 즐겨찾기'}</span></button><p class="hint">등록 후에도 옷장에서 하트(♡)를 눌러 바꿀 수 있어요.</p></div>
      <div><div class="label" id="color-label">③ 색상</div><div class="color-choices" id="color-choices" role="group" aria-labelledby="color-label">${colorOptions}</div></div>
      ${isUmbrella?`<div class="closet-help" role="status" style="margin:0">☂️ <b>우산은 두께나 의류 소재를 선택하지 않아도 돼요.</b><br>색상만 고른 뒤 바로 옷장에 추가해 주세요.</div>`:`
      <div><div class="label" id="thick-label">④ 두께</div><div class="thickness-choices" id="thickness-choices" role="group" aria-labelledby="thick-label">${thickOptions}</div></div>
      <div><div class="label" id="fabric-label">⑤ 소재 <span class="gray" style="font-weight:500">(옷 택 참고 · 여러 개 선택 가능)</span></div><div class="fabric-choices" id="fabric-choices" role="group" aria-labelledby="fabric-label">${fabricOptions}</div><p class="hint">면과 폴리에스터처럼 여러 소재를 누르면 <b>혼방</b>으로 저장돼요. ‘잘 모르겠어요’는 다른 소재와 동시에 선택할 수 없어요.</p><p class="hint" aria-live="polite">선택된 소재: <b>${chosenFabrics.length?safe(fabricLabel({fabrics:chosenFabrics})):'없음 · 소재를 선택해 주세요'}</b></p></div>`}
      ${button('＋ 이 옷을 옷장에 추가하기','add-cloth','primary add-button')}
      <p class="hint multi-add-note" role="status">추가한 뒤에도 이 화면에 머물러요. 다른 옷을 이어서 등록해 보세요.</p>
     </div></section>
     ${savedWardrobe}
   </main>`;
  }
  return `<main class="wrap wardrobe-overview"><section class="page-heading"><span class="eyebrow">MY WARDROBE · ${count}벌 등록</span><h1>나의 옷장</h1><p class="subtext">저장된 옷장이에요. 옷을 더 추가할 때만 등록 화면을 열고, 원하는 만큼 추가한 뒤 계속할 수 있어요.</p></section>
   ${button('＋ 옷장에 옷 추가하기','closet-add','primary wardrobe-add-top')}
   ${savedWardrobe}</main>`;
}

function app(){return `<main class="wrap"><section class="page-heading"><div class="eyebrow">SMART DAILY WARDROBE</div><h1>오늘도, 슬기로운 옷장생활 👋</h1><p class="subtext">옷장에 등록한 <b>${wardrobeCount()}벌</b>의 옷을 바탕으로 도와드릴게요.</p><button type="button" class="saved-shortcut" data-act="view-saved"><span>▤ 저장한 코디 보기</span><span class="saved-count">${state.savedOutfits.length}</span></button></section><nav class="tabs" aria-label="서비스 선택" role="tablist">${[['recommend','☀️ 오늘 옷 추천'],['care','🫧 옷 관리'],['dispose','♻️ 옷 폐기']].map(([k,v])=>`<button role="tab" aria-selected="${state.tab===k}" data-act="tab" data-key="${k}" class="tab">${v}</button>`).join('')}</nav><section role="tabpanel">${state.tab==='recommend'?recTab():state.tab==='care'?careTab():disposeTab()}</section><div class="spacer"></div></main>`}
function wcode(code){if([71,73,75,77,85,86].includes(code))return ['눈','🌨️'];if([51,53,55,56,57,61,63,65,66,67,80,81,82,95,96,99].includes(code))return ['비','🌧️'];if([45,48].includes(code))return ['안개','🌫️'];if(code===3)return ['흐림','☁️'];if([1,2].includes(code))return ['구름 조금','⛅'];return ['맑음','☀️'];}
function weatherPanel(){
 const m=state.manual,w=state.weather;
 const states=[['clear','☀️ 맑음'],['partly','⛅ 구름 조금'],['cloud','☁️ 흐림'],['rain','🌧️ 비'],['snow','🌨️ 눈']];
 return `<section class="naver-weather" aria-label="오늘 날씨 직접 입력">
  <div class="naver-intro"><div><span class="eyebrow">STEP 01 · WEATHER</span><h2 class="section-title" style="margin-top:6px">오늘 날씨를 알려주세요</h2></div><span style="font-size:26px" aria-hidden="true">🌤️</span></div>
  <p class="naver-steps">날씨 앱에서 <b>오늘의 최저·최고기온</b>과 <b>날씨</b>를 확인해 입력해 주세요. 별도의 위치 권한이나 인터넷 연결 없이 코디를 추천할게요.</p>
  <div class="manual-weather-inputs">
    <div><label class="label" for="nv-low">오늘의 최저기온 (°C) <b style="color:#ac715a">*</b></label><input id="nv-low" class="field" type="number" step="0.1" min="-50" max="55" inputmode="decimal" autocomplete="off" placeholder="예: 5" value="${safe(m.low)}" required></div>
    <div><label class="label" for="nv-high">오늘의 최고기온 (°C) <b style="color:#ac715a">*</b></label><input id="nv-high" class="field" type="number" step="0.1" min="-50" max="55" inputmode="decimal" autocomplete="off" placeholder="예: 16" value="${safe(m.high)}" required></div>
    <div class="weather-sky-input"><label class="label" for="nv-sky">오늘의 날씨 <b style="color:#ac715a">*</b></label><select id="nv-sky" class="field" required><option value="" disabled ${!m.rain?'selected':''}>날씨 선택하기</option>${states.map(([k,label])=>`<option value="${k}" ${m.rain===k?'selected':''}>${label}</option>`).join('')}</select></div>
  </div>
  <p class="manual-weather-note">※ 입력한 최저·최고기온의 범위를 참고해 옷을 골라요. 시간대별 기온이나 체감온도까지 정확하게 예측하는 기능은 아니에요.</p>
  ${w?`<div class="weather-applied" aria-live="polite"><div class="weather-current-top"><div><span class="weather-source-label">입력한 오늘의 날씨</span><h3>${wcode(w.code)[1]} 최저 ${w.low}° · 최고 ${w.high}°</h3><span class="weather-caption">${wcode(w.code)[0]} 기준으로 코디를 골랐어요</span></div><span class="weather-hero-emoji" aria-hidden="true">${wcode(w.code)[1]}</span></div></div>`:''}
 </section>`;
}
function occasionPanel(){return `<section class="surface pad occasion-section" aria-label="외출 목적 선택"><span class="eyebrow">STEP 02 · OCCASION</span><h2 class="section-title" style="margin-top:7px">오늘 어디 가세요?</h2><p class="subtext">외출 목적에 맞게 옷 종류와 색상, 단정함까지 고려할게요.</p><div class="occasion-grid">${OCCASIONS.map(([id,emoji,label])=>`<button type="button" class="occasion-chip" data-act="occasion" data-val="${id}" aria-pressed="${state.occasion===id}"><span class="em">${emoji}</span><span>${label}</span></button>`).join('')}</div>${state.occasion==='other'?`<div class="occasion-other"><label class="label" for="occasion-other-text">어떤 일정인지 적어 주세요 <b style="color:#ac715a">*</b></label><input class="field" id="occasion-other-text" maxlength="70" placeholder="예: 가족 외식, 전시회 관람" value="${safe(state.occasionOther)}"><p class="hint">자유 입력은 일부 키워드를 제외하면 편안한 기본 코디로 추천돼요.</p></div>`:''}</section>`}
function recTab(){return `<div><div>${weatherPanel()}${occasionPanel()}<section class="surface pad mt-18"><h2 class="section-title">👚 나의 옷장에서 골라드릴게요</h2><p class="subtext">오늘의 날씨와 외출 목적을 고려해 옷장 속 코디를 고르고, 없는 종류 중 필요한 옷만 구매 후보로 알려드려요.</p><div class="action-row">${button('오늘의 코디 + 살 옷 추천받기 →','recommend','primary w-100')}</div></section></div><div style="margin-top:16px">${state.rec?recommendResult():`<div class="surface pad"><span class="eyebrow">YOUR DAILY OUTFIT</span><div class="empty" style="margin-top:16px"><span class="big">👗</span>최저·최고기온, 날씨와 외출 목적을 입력한 뒤<br><b>‘추천받기’</b>를 눌러 주세요.<br>옷장 속 코디와 부족한 옷을 함께 찾아드릴게요.</div></div>`}</div></div>`}
function piece(it,role){return `<div class="outfit-piece"><span class="piece-icon">${it&&['top','outer','dress'].includes(category(it.type).role)?garmentSvg(it):it&&category(it.type).role==='bottom'?foldedSvg(it):it?category(it.type).emoji:'✦'}</span><div class="piece-kicker">${role}</div><div class="piece-name">${it?safe(nameOf(it)):'추천 없음'}</div><div class="piece-detail">${it?safe(PALETTE[it.color]?.[0]+(it.type==='umbrella'?' · 우산':' · 두께 '+it.thick+'/5')):'옷장에 적절한 옷이 없어요'}</div></div>`}
function recommendResult(){const x=state.rec;let enough=x.suitable!==false&&(x.isDress|| (x.top&&x.bottom));let accessories=[];if(x.scarf)accessories.push(`🧣 ${safe(nameOf(x.scarf))}`);if(x.gloves)accessories.push(`🧤 ${safe(nameOf(x.gloves))}`);if(x.umbrella)accessories.push(`☂️ ${safe(nameOf(x.umbrella))}`);return `<div class="surface pad"><div class="result-head"><div class="result-hero-icon">${enough?'✨':'🧺'}</div><div><span class="eyebrow">OUTFIT PICK</span><h3>${enough?'오늘은 이렇게 입어 보세요!':'이 일정에 어울리는 조합이 부족해요'}</h3></div></div>${enough?`<div class="outfit-grid">${piece(x.outer,'겉옷')}${piece(x.top,x.isDress?'원피스':'상의')}${x.isDress?'<div class="outfit-piece"><span class="piece-icon">👗</span><div class="piece-kicker">하의</div><div class="piece-name">원피스에 포함</div><div class="piece-detail">별도 하의 없이 입는 코디예요</div></div>':piece(x.bottom,'하의')}</div>`:`<div class="no-results">옷장 안에서 이 일정에 맞는 조합을 찾지 못했어요. 없는 옷을 만들어 추천하지 않을게요.</div>`}<div class="why"><b>💬 이렇게 추천한 이유</b><br>${safe(x.reason)}</div>${accessories.length?`<div class="extra"><b>함께 챙길 소품</b><br>${accessories.join(' · ')}</div>`:''}${x.warning?`<div class="no-results">${safe(x.warning)}</div>`:''}${enough?`<div class="saved-outfit-actions">${isSavedOutfit(x)?button('✓ 저장된 코디 · 다시 보기','view-saved','saved-done'):button('이 코디 저장하기','save-outfit','primary save-outfit-btn')}<button type="button" class="saved-view-link" data-act="view-saved">저장한 코디 보기 (${state.savedOutfits.length}) →</button></div>`:''}<div class="action-row">${button('↻ 다른 코디 추천받기','recommend-again','secondary')}${button('내 옷장 편집','edit','ghost')}</div></div>${buyingCard(x)}`}
// A saved outfit stores a snapshot: deleting a garment later does not erase the memory.
function outfitSignature(x){
 return [x.isDress?'dress':'separates',x.top?.id||'',x.bottom?.id||'',x.outer?.id||'',x.scarf?.id||'',x.gloves?.id||'',x.umbrella?.id||''].join('|');
}
function isSavedOutfit(x){return state.savedOutfits.some(o=>o.signature===outfitSignature(x))}
function snapshotGarment(it){return it?{id:it.id,type:it.type,color:it.color,thick:it.thick,fabric:it.fabric,fabrics:fabricKeys(it),favorite:Boolean(it.favorite)}:null}
function saveCurrentOutfit(){
 const x=state.rec;
 if(!x||x.suitable===false||!x.top||(!x.isDress&&!x.bottom)){notify('먼저 오늘의 코디를 추천받아 주세요.');return}
 const signature=outfitSignature(x);
 if(isSavedOutfit(x)){notify('이미 저장한 코디예요. 저장한 코디에서 확인해 주세요.','info');move('saved');return}
 const saved={
  id:randId(),signature,savedAt:new Date().toISOString(),occasionLabel:x.occasionLabel||'외출',
  weather:{low:Number(state.manual.low),high:Number(state.manual.high),sky:state.manual.rain},
  reason:x.reason||'',isDress:Boolean(x.isDress),
  outfit:{top:snapshotGarment(x.top),bottom:snapshotGarment(x.bottom),outer:snapshotGarment(x.outer),scarf:snapshotGarment(x.scarf),gloves:snapshotGarment(x.gloves),umbrella:snapshotGarment(x.umbrella)}
 };
 state.savedOutfits.unshift(saved);
 save();render();notify('오늘의 코디를 저장했어요! 저장한 코디에서 다시 볼 수 있어요. ♡','success');
}
function savedOutfitsPage(){
 const cards=state.savedOutfits.map(o=>{
  const x=o.outfit||{};
  const ids=[x.top,x.bottom,x.outer,x.scarf,x.gloves,x.umbrella].filter(Boolean).map(it=>it.id);
  const missing=ids.some(id=>!state.items.some(it=>it.id===id));
  const wx=o.weather||{},sky=({clear:'맑음',partly:'구름 조금',cloud:'흐림',rain:'비',snow:'눈'})[wx.sky]||'날씨 미기록';
  const date=new Date(o.savedAt);const dateLabel=Number.isNaN(date.valueOf())?'저장 날짜 미상':date.toLocaleDateString('ko-KR');
  const accessories=[x.scarf&&`🧣 ${safe(nameOf(x.scarf))}`,x.gloves&&`🧤 ${safe(nameOf(x.gloves))}`,x.umbrella&&`☂️ ${safe(nameOf(x.umbrella))}`].filter(Boolean);
  return `<article class="surface saved-outfit-card"><div class="saved-outfit-header"><div><span class="eyebrow">SAVED OUTFIT · ${safe(dateLabel)}</span><h3>${safe(o.occasionLabel||'나의 코디')}</h3></div><button type="button" class="saved-remove" data-act="delete-saved" data-id="${safe(o.id)}" aria-label="이 저장 코디 삭제">삭제</button></div>
  <p class="saved-outfit-meta">최저 ${Number.isFinite(wx.low)?safe(wx.low):'–'}°C · 최고 ${Number.isFinite(wx.high)?safe(wx.high):'–'}°C · ${safe(sky)}</p>
  <div class="outfit-grid">${piece(x.outer,'겉옷')}${piece(x.top,o.isDress?'원피스':'상의')}${o.isDress?'<div class="outfit-piece"><span class="piece-icon">👗</span><div class="piece-kicker">하의</div><div class="piece-name">원피스에 포함</div></div>':piece(x.bottom,'하의')}</div>
  ${accessories.length?`<div class="extra" style="margin-top:0"><b>함께 챙길 소품</b><br>${accessories.join(' · ')}</div>`:''}
  ${o.reason?`<p class="saved-outfit-reason">💬 ${safe(o.reason)}</p>`:''}
  ${missing?'<p class="saved-outfit-note">일부 옷은 현재 옷장에서 삭제되었지만, 저장 당시의 코디는 그대로 남겨두었어요.</p>':''}
  </article>`;
 }).join('');
 return `<main class="wrap saved-outfits-page"><section class="page-heading"><span class="eyebrow">MY SAVED OUTFITS</span><div class="saved-outfits-header"><h1>저장한 코디</h1><span class="saved-count" style="color:#806851;background:#f4eadf;padding:7px 11px;border-radius:50px;font-weight:800;font-size:12px">${state.savedOutfits.length}개</span></div><p class="subtext">마음에 들었던 코디를 모아뒀어요. 필요할 때 언제든 다시 꺼내 보세요.</p></section>
 ${cards?`<section class="saved-outfits-list">${cards}</section>`:'<div class="surface pad"><div class="empty"><span class="big">▤</span>아직 저장한 코디가 없어요.<br>오늘의 코디를 추천받고 <b>‘이 코디 저장하기’</b>를 눌러 보세요.</div></div>'}
 <div class="action-row" style="margin-top:17px">${button('← 오늘의 옷 추천으로','back-saved','secondary w-100')}</div></main>`;
}
function selectItemGrid(selected){
 const found=state.items.find(i=>i.id===selected);
 return `<div class="wardrobe-select-wrap">
   <p class="wardrobe-select-hint">옷걸이에 걸린 옷, 선반의 하의, 수납칸의 소품을 직접 눌러 선택해 주세요.</p>
   ${wardrobeScene(true,selected)}
   <div class="wardrobe-selected-status" role="status">${found?`<span class="chosen-indicator">✓</span><span><b>${safe(nameOf(found))}</b> 선택됨${isBasic(found)||found.type==='umbrella'?'':` · 두께 ${safe(thicknessLabel(found))}`}</span>`:'옷장 속 물건을 하나 선택해 주세요.'}</div>
 </div>`;
}
function symbolSvg(type,note){const base='fill="none" stroke="#365642" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"';const X='<path d="M15 11 L39 34 M39 11 L15 34" stroke="#bf6658" stroke-width="2.6"/>';
 let paths='';
 if(type==='wash'||type==='hand'||type==='noWash')paths=`<path d="M5 13 L11 37 Q27 43 43 37 L49 13 Q38 18 27 13 Q16 8 5 13"/>${type==='hand'?'<path d="M20 28l3-12q1-3 3-1l0 7 2-5q2-2 3 0v5q4-3 5 1l-5 10"/>':type==='noWash'?X:`<text x="27" y="31" text-anchor="middle" font-size="13" font-weight="800" fill="#365642" stroke="none">${note==='30—'?'30':note}</text>${note==='30—'?'<path d="M13 45h28"/>':''}`}`;
 else if(type==='bleach'||type==='oxygen'||type==='noBleach')paths=`<path d="M27 7 L5 43 L49 43 Z"/>${type==='noBleach'?X:type==='oxygen'?'<path d="M16 34H38"/>':''}`;
 else if(['tumble','noTumble','flat','hang','shade'].includes(type))paths=`<rect x="7" y="6" width="40" height="38" rx="4"/>${type==='tumble'?`<circle cx="27" cy="26" r="13"/><text x="27" y="31" font-size="17" font-weight="800" fill="#365642" stroke="none" text-anchor="middle">${note==='1'?'•':'••'}</text>`:type==='noTumble'?'<circle cx="27" cy="26" r="13"/>'+X:type==='flat'?'<path d="M13 26h28"/>':type==='hang'?'<path d="M14 16h26M27 16v19"/>':'<path d="M13 25h27M18 32v7 M37 32v7"/>'}`;
 else if(['iron','noIron'].includes(type))paths=`<path d="M6 39 Q8 27 15 22 H38 Q43 25 46 39 Z"/><path d="M14 20h26v-5H28"/>${type==='noIron'?X:`<text x="25" y="35" font-size="13" fill="#365642" stroke="none" text-anchor="middle">${'•'.repeat(Number(note)||1)}</text>`}`;
 else if(['dryClean','noDryClean'].includes(type))paths=`<circle cx="27" cy="25" r="18"/>${type==='noDryClean'?X:'<text x="27" y="32" font-size="23" font-weight="700" text-anchor="middle" stroke="none" fill="#365642">P</text>'}`;
 else paths='<circle cx="27" cy="24" r="18" stroke-dasharray="3 4"/><text x="27" y="32" text-anchor="middle" font-size="23" font-weight="800" stroke="none" fill="#789183">?</text>';
 return `<svg viewBox="0 0 54 52" xmlns="http://www.w3.org/2000/svg" aria-hidden="true"><g ${base}>${paths}</g></svg>`;}
const CARE_MODES=[
 ['wash','🫧','세탁하기','세탁 준비부터 건조까지'],
 ['stain','🧽','얼룩 제거','오염 성분·발생 시점별'],
 ['store','📦','보관하기','소재·보관 기간별'],
 ['styler','🌬️','의류관리기','스타일러·에어드레서 주의사항'],
 ['compare','🧺','함께 세탁','옷장 속 다른 옷과 비교']
];
const CARE_STAINS=[['food','🍝','음식물'],['coffee','☕','커피·음료'],['oil','🫒','기름'],['makeup','💄','화장품'],['ink','🖊️','잉크'],['blood','🩸','혈액'],['mud','🪴','흙·진흙'],['scorch','🔥','그을림·태움']];
const LABEL_UNKNOWN={wash:'washUnknown',bleach:'bleachUnknown',dry:'dryUnknown',iron:'ironUnknown',professional:'proUnknown'};
function validCareSymbols(syms){return GROUP_SYMBOLS.every(g=>g.options.some(o=>o[0]===syms?.[g.id]))}
function selectedCareLabels(syms){return GROUP_SYMBOLS.map(g=>`${g.title.replace(/^\S+\s*/, '')}: ${g.options.find(o=>o[0]===syms?.[g.id])?.[1]||'미등록'}`).join(' · ')}
function careLabelForm(){return `<div class="care-label-editor">
  <div class="legal-note">옷에 적힌 기호를 선택해 주세요. 아래 그림은 이해를 돕기 위한 간략한 그림이며, 제조사 관리택의 표시가 우선합니다.</div>
  ${GROUP_SYMBOLS.map(g=>`<section class="symbol-group"><h3>${g.title}</h3><p class="hint" style="margin:-5px 0 10px">${g.hint}</p><div class="symbols">${g.options.map(o=>`<button class="symbol" type="button" data-act="symbol" data-group="${g.id}" data-val="${o[0]}" aria-pressed="${state.careSyms[g.id]===o[0]}">${symbolSvg(o[2],o[3])}<span>${o[1]}</span></button>`).join('')}</div></section>`).join('')}
  <button type="button" class="primary care-full-btn" data-act="care-save-label">✓ 이 옷의 세탁표시 저장하기</button>
  <button type="button" class="care-muted-link" data-act="care-label-unknown">세탁표시를 모르겠어요 · 모두 ‘모름’으로 저장</button>
 </div>`}
function careExtraInput(){
 if(state.careMode==='stain')return `<div class="care-extra"><h3 class="care-extra-heading">무엇이 묻었나요?</h3><div class="care-choice-grid">${CARE_STAINS.map(([id,emoji,name])=>`<button data-act="care-stain" data-val="${id}" type="button" class="care-choice" aria-pressed="${state.careStain===id}"><span>${emoji}</span>${name}</button>`).join('')}</div><h3 class="care-extra-heading">언제 생겼나요?</h3><div class="care-choice-grid two">${[['fresh','방금 묻었어요'],['dry','시간이 지났어요']].map(([id,t])=>`<button type="button" class="care-choice" data-act="care-age" data-val="${id}" aria-pressed="${state.careAge===id}">${t}</button>`).join('')}</div></div>`;
 if(state.careMode==='store')return `<div class="care-extra"><h3 class="care-extra-heading">얼마나 보관할 예정인가요?</h3><div class="care-choice-grid two">${[['short','일상 보관'],['long','계절이 바뀔 때까지']].map(([id,t])=>`<button type="button" class="care-choice" data-act="care-storage" data-val="${id}" aria-pressed="${state.careStorage===id}">${t}</button>`).join('')}</div></div>`;
 if(state.careMode==='styler')return `<div class="care-extra"><h3 class="care-extra-heading">사용하는 의류관리기</h3><div class="care-choice-grid two">${[['lg','LG 스타일러'],['samsung','삼성 에어드레서'],['other','다른 제품'],['unknown','모델을 잘 모르겠어요']].map(([id,t])=>`<button type="button" class="care-choice" data-act="care-device" data-val="${id}" aria-pressed="${state.careStylerDevice===id}">${t}</button>`).join('')}</div><label class="label" for="care-device-model" style="margin-top:15px">모델명 (선택사항)</label><input type="text" class="field" id="care-device-model" maxlength="60" value="${safe(state.careStylerModel)}" placeholder="예: S5MBUA"/><h3 class="care-extra-heading">사용하고 싶은 목적</h3><div class="care-choice-grid two">${[['fresh','냄새·탈취'],['wrinkle','구김 완화'],['dry','건조'],['gentle','섬세 의류 관리']].map(([id,t])=>`<button type="button" class="care-choice" data-act="care-styler-goal" data-val="${id}" aria-pressed="${state.careStylerGoal===id}">${t}</button>`).join('')}</div><p class="hint">기종마다 지원 코스가 달라요. 자동으로 사용 가능하다고 확정하지 않고, 확인할 조건을 안내해 드립니다.</p></div>`;
 if(state.careMode==='compare'){
  const options=state.items.filter(x=>x.id!==state.careItem&&x.type!=='umbrella');
  return `<div class="care-extra"><h3 class="care-extra-heading">함께 세탁할 옷을 고르세요</h3><p class="hint" style="margin-bottom:12px">옷장에 있는 옷 중 여러 벌을 선택할 수 있어요. 추가 의류의 세탁택이 미등록된 경우에는 안전을 위해 ‘판단 보류’로 안내합니다.</p><div class="care-compare-grid">${options.map(it=>`<button class="care-compare-item" type="button" data-act="care-compare-item" data-id="${safe(it.id)}" aria-pressed="${state.careCompareIds.includes(it.id)}"><span class="care-compare-svg">${garmentSvg(it)}</span><span class="care-compare-name">${safe(nameOf(it))}</span><span class="care-compare-desc">${isBasic(it)?'기본 수납':safe(thicknessLabel(it))} · ${validCareSymbols(it.careSymbols)?'관리표시 저장됨':'관리표시 미등록'}</span></button>`).join('')}</div>${options.length?'':'<p class="hint">비교할 다른 옷이 없어요. 먼저 옷장에 옷을 추가해 주세요.</p>'}</div>`;
 }
 return '';
}
function careTab(){
 if(state.careResult)return careResult();
 if(state.careStep===1)return `<div class="surface pad"><div class="stepper"><span class="current">1 · 옷 선택</span><span>2 · 관리 목적</span><span>3 · 관리 안내</span></div><h2 class="section-title">어떤 옷을 관리할까요?</h2><p class="subtext mb-12">옷장에 걸려 있는 옷을 직접 눌러 주세요. 등록했던 소재와 관리표시를 활용해 드립니다.</p>${selectItemGrid(state.careItem)}<div class="action-row">${button('다음 →','care-next1','primary')}</div></div>`;
 const item=state.items.find(i=>i.id===state.careItem);
 if(!item){state.careStep=1;return `<div class="surface pad">관리할 옷을 다시 선택해 주세요.${button('← 옷 고르기','care-back','secondary')}</div>`}
 const nonTextile=item.type==='umbrella';
 const stored=nonTextile||validCareSymbols(item.careSymbols);
 return `<div class="surface pad care-page"><div class="stepper"><span>1 · 옷 선택</span><span class="current">2 · 관리 목적</span><span>3 · 관리 안내</span></div>
 <div class="result-head"><span class="result-hero-icon">${category(item.type).emoji}</span><div><h2 class="section-title" style="margin:0">${safe(nameOf(item))}</h2><p class="hint">${safe(fabricLabel(item))} · ${isBasic(item)?'기본 수납':item.type==='umbrella'?'두께 선택 없음':`두께 ${safe(thicknessLabel(item))}`}</p></div></div>
 ${nonTextile?`<div class="care-label-box"><b>☂️ 우산은 관리택을 입력하지 않아도 돼요.</b><p class="care-label-list">우산은 일반 의류가 아니므로 세탁기호 대신 우산의 천·살대와 제조사 안내를 기준으로 관리 방법을 알려드릴게요.</p></div>`:`<div class="care-label-box"><div class="care-label-top"><div><b>🏷️ 이 옷의 세탁표시</b><p>${stored?'이전에 저장한 세탁표시를 불러왔어요.':'처음 한 번만 등록하면 다음부터 자동으로 불러와요.'}</p></div>${stored&&!state.careEditingLabels?`<button class="care-edit-link" type="button" data-act="care-edit-label">수정하기</button>`:''}</div>${stored&&!state.careEditingLabels?`<p class="care-label-list">${safe(selectedCareLabels(item.careSymbols))}</p>`:careLabelForm()}</div>`}
 <h3 class="care-section-heading">오늘 어떤 관리가 필요하세요?</h3><div class="care-mode-grid">${CARE_MODES.map(([id,emoji,title,desc])=>`<button type="button" class="care-mode" data-act="care-mode" data-val="${id}" aria-pressed="${state.careMode===id}"><span class="care-mode-emoji">${emoji}</span><b>${title}</b><small>${desc}</small></button>`).join('')}</div>
 ${careExtraInput()}
 <div class="action-row">${button('← 옷 다시 선택','care-back','secondary')}${button('관리방법 보기 →','care-next2','primary')}</div></div>`;
}
function careResult(){
 const r=state.careResult;
 const item=state.items.find(i=>i.id===state.careItem);
 const mode=CARE_MODES.find(m=>m[0]===state.careMode);
 return `<div class="surface pad care-page"><div class="stepper"><span>1 · 옷 선택</span><span>2 · 관리 목적</span><span class="current">3 · 관리 안내</span></div>
 <div class="result-head"><span class="result-hero-icon">${mode?.[1]||'🧴'}</span><div><div class="eyebrow">MY CLOTHES CARE</div><h2 class="result-title">${safe(nameOf(item))}, 이렇게 관리해 주세요!</h2></div></div>
 <div class="tag-line"><span class="small-tag">${safe(fabricLabel(item))}</span><span class="small-tag">${safe(mode?.[2]||'관리')}</span></div>
 ${r.verdict?`<div class="care-verdict">${safe(r.verdict)}</div>`:''}<div class="why mt-18"><b>💬 맞춤 관리 안내</b><br>${safe(r.summary)}</div>
 ${r.sections.map((section,idx)=>`<section class="result-block"><h4>${safe(section.title)}</h4><ol>${section.steps.map(t=>`<li>${safe(t)}</li>`).join('')}</ol></section>`).join('')}
 ${r.warnings.length?`<div class="no-results"><b>⚠️ 주의해 주세요</b><ul style="margin:8px 0 0;padding-left:20px">${r.warnings.map(w=>`<li>${safe(w)}</li>`).join('')}</ul></div>`:''}
 <div class="legal-note">저장한 세탁표시와 소재를 토대로 만든 일반적인 관리 가이드예요. 옷 제조사의 관리표시·세제 설명·기기별 사용설명서가 우선합니다. <a href="https://www.ginetex.net/en/care-labelling/" target="_blank" rel="noopener noreferrer">세탁표시 출처</a> · <a href="https://www.cleaninginstitute.org/cleaning-tips/clothes/stain-removal-guide" target="_blank" rel="noopener noreferrer">얼룩 관리 출처</a> · <a href="https://www.lg.com/us/support/help-library/lg-styler-clothes-are-damaged--20154629827686" target="_blank" rel="noopener noreferrer">의류관리기 주의사항</a></div>
 <div class="action-row">${button('← 관리 목적 바꾸기','care-edit-symbol','secondary')}${button('다른 옷 관리하기','care-reset','primary')}</div></div>`;
}
function disposeTab(){if(state.disposeResult)return disposeResult();if(state.disposeStep===1)return `<div class="surface pad"><div class="stepper"><span class="current">1 · 옷 선택</span><span>2 · 상태·특성 확인</span><span>3 · 배출 결과</span></div><h2 class="section-title">어떤 옷이나 소품을 정리할까요?</h2><p class="subtext mb-12">나의 옷장에서 배출할 옷이나 소품을 골라 주세요.</p>${selectItemGrid(state.disposeItem)}<div class="action-row">${button('다음 →','dispose-next1','primary')}</div></div>`;
 const item=state.items.find(i=>i.id===state.disposeItem);return `<div class="surface pad"><div class="stepper"><span>1 · 옷 선택</span><span class="current">2 · 상태·특성 확인</span><span>3 · 배출 결과</span></div><h2 class="section-title">${safe(nameOf(item))}, 현재 어떤 상태인가요?</h2><p class="subtext mb-12">${item?.type==='umbrella'?'우산은 재질별 분리 가능 여부와 크기에 따라 배출방법이 달라져요.':'오염과 재사용 가능 여부에 맞는 상태를 선택해 주세요.'}</p><div class="disposal-options">${disposalConditions(item?.type).map(([id,emoji,label])=>`<button class="disposal-option" data-act="condition" data-val="${id}" aria-pressed="${state.condition===id}"><span class="em">${emoji}</span>${label}</button>`).join('')}</div><div class="action-row">${button('← 이전','dispose-back','secondary')}${button('다음 → 배출방법 보기','dispose-next2','primary')}</div></div>`}
function disposeResult(){const r=state.disposeResult;const item=state.items.find(i=>i.id===state.disposeItem);return `<div class="surface pad"><div class="stepper"><span>1 · 옷 선택</span><span>2 · 상태·특성 확인</span><span class="current">3 · 배출 결과</span></div><div class="result-head"><span class="result-hero-icon">${r.emoji}</span><div><div class="eyebrow">CLOTHING DISPOSAL GUIDE</div><h2 class="result-title">${safe(r.title)}</h2></div></div><p class="subtext" style="margin:8px 0 17px"><b>${safe(nameOf(item))}</b> · ${isBasic(item)?'일반 종량제봉투 기본 배출':safe(disposalConditions(item?.type).find(c=>c[0]===state.condition)?.[2]||'')}</p><div class="why"><b>💬 이렇게 해보세요</b><br>${safe(r.summary)}</div><div class="result-block"><h4>♻️ 배출하는 순서</h4><ol>${r.steps.map(s=>`<li>${safe(s)}</li>`).join('')}</ol></div>${r.alternative?`<div class="disposal-fallback"><b>${r.alternativeTitle||'추가 안내'}</b><br>${safe(r.alternative)}</div>`:''}<div class="legal-note">${item?.type==='umbrella'?'우산은 재질별 분리, 종량제봉투, 대형폐기물 중 상태·크기에 따라 처리합니다. 일부 지자체에서는 별도로 대형폐기물로 분류해요.':isBasic(item)?'속옷과 양말은 이 서비스에서 일반 종량제봉투 배출을 기본으로 안내합니다.':'전국적인 의류·섬유 소품 배출의 일반 원칙을 적용합니다. 모자·목도리·장갑은 수거함마다 수거 가능한 품목이 다를 수 있어요.'} <a href="${item?.type==='umbrella'?'https://www.wasteguide.or.kr/front/dischargeMethod/dictionaryView.do?niIdx=303':'https://www.wasteguide.or.kr/front/dischargeMethod/dictionaryView.do?niIdx=536'}" target="_blank" rel="noopener noreferrer">공식 기준 출처</a></div><div class="action-row">${button('다른 옷 선택','dispose-reset','secondary')}${isBasic(item)?'':button('이 옷을 옷장에서 삭제','dispose-remove','primary')}</div></div>`}
function render(){el.innerHTML=header()+ (state.page==='landing'?landing():state.page==='closet'?closet():state.page==='saved'?savedOutfitsPage():app())+`<div class="wrap">${footer()}</div>`;}
// Once a user returns to today's outfit input page, start with fresh temperatures.
// Keep wardrobe, saved outfits, chosen weather condition and occasion intact.
function resetWeatherTemperatures(){
 state.manual.low='';
 state.manual.high='';
 state.weather=null;
 state.rec=null;
 state.recHistory=[];
 state.recKey='';
}
function move(page){
 if(page==='app'&&state.tab==='recommend')resetWeatherTemperatures();
 if(page==='closet'){
   state.closetReturn=state.page==='app'||state.page==='saved'?'app':'landing';
   state.closetFormOpen=!state.hasEverRegistered&&wardrobeCount()===0;
 }
 state.page=page;render();window.scrollTo({top:0,behavior:'smooth'});
}
function navigateBack(){
 if(state.page==='saved'){move('app');return;}
 if(state.page==='closet'){
   if(state.closetFormOpen&&wardrobeCount()>0){state.closetFormOpen=false;render();return;}
   move(wardrobeCount()>0?'app':state.closetReturn);return;
 }
 if(state.page==='app'){
   if(state.tab==='care'){
     if(state.careResult){state.careResult=null;state.careStep=2;render();return;}
     if(state.careStep===2){state.careStep=1;render();return;}
   }
   if(state.tab==='dispose'){
     if(state.disposeResult){const chosen=state.items.find(i=>i.id===state.disposeItem);state.disposeResult=null;state.disposeStep=isBasic(chosen||{})?1:2;render();return;}
     if(state.disposeStep===2){state.disposeStep=1;render();return;}
   }
   if(state.tab==='recommend'&&state.rec){resetWeatherTemperatures();render();return;}
   move('landing');return;
 }
 move('landing');
}
function randId(){return 'w'+Date.now().toString(36)+Math.random().toString(36).slice(2,9)}
function currentClothForm(){
  const type=document.getElementById('cl-type');
  if(type)state.draft.type=type.value;
}
function askRequiredChoice(message,selector){
 notify(message,'error');
 const target=document.querySelector(selector);
 if(target){
  target.scrollIntoView({block:'center',behavior:'smooth'});
  const control=target.matches('select,input,button')?target:target.querySelector('button,select,input');
  if(control)control.focus({preventScroll:true});
 }
}
function addCloth(){
 currentClothForm();
 const d=state.draft;
 if(!CAT[d.type]||isBasic({type:d.type})){
  askRequiredChoice('옷 종류를 먼저 선택해 주세요.','#cl-type');return;
 }
 if(!Number.isInteger(d.color)||!PALETTE[d.color]){
  askRequiredChoice('색상을 선택해 주세요.','#color-choices');return;
 }
 const umbrella=d.type==='umbrella';
 const keys=Array.isArray(d.fabrics)?d.fabrics.filter(k=>FABRIC_CHOICES.includes(k)):[];
 if(!umbrella){
  if(!Number.isInteger(d.thick)||d.thick<1||d.thick>5){
   askRequiredChoice('옷의 두께를 선택해 주세요.','#thickness-choices');return;
  }
  if(!keys.length||(keys.includes('unknown')&&keys.length>1)){
   askRequiredChoice('옷의 소재를 하나 이상 선택해 주세요. 소재를 모르면 ‘잘 모르겠어요’를 선택해 주세요.','#fabric-choices');return;
  }
 }
 state.items.push({id:randId(),type:d.type,color:d.color,thick:umbrella?null:d.thick,fabric:umbrella?'unknown':keys.length===1?keys[0]:'blend',fabrics:umbrella?[]:[...keys],favorite:Boolean(d.favorite)});
 // Reset mandatory choices to prevent adding an unselected second garment.
 state.draft={type:'',color:null,thick:null,fabrics:[],favorite:false};
 state.rec=null;state.recHistory=[];state.hasEverRegistered=true;state.closetFormOpen=true;
 save();render();notify(`${wardrobeCount()}벌 등록 완료! 다른 옷도 계속 추가할 수 있어요. 👕`,'success');
}
// Delete immediately on X; avoid native confirm dialogs blocked in embedded browsers.
function deleteCloth(id){
 const item=state.items.find(x=>x.id===id);
 if(!item){notify('삭제할 옷을 찾지 못했어요. 옷장을 다시 확인해 주세요.');return;}
 if(isBasic(item)){notify('속옷과 양말은 기본 수납 아이템이에요.','info');return;}
 state.items=state.items.filter(x=>x.id!==id);
 if(state.careItem===id){state.careItem=null;state.careResult=null;state.careStep=1;state.careCompareIds=[];}
 else state.careCompareIds=state.careCompareIds.filter(x=>x!==id);
 if(state.disposeItem===id){state.disposeItem=null;state.disposeResult=null;state.disposeStep=1;state.condition=null;}
 state.rec=null;state.recHistory=[];
 save();render();notify(`‘${nameOf(item)}’을(를) 옷장에서 삭제했어요.`,'success');
}
function saveWeatherInputs(){
 for(const key of ['low','high']){const input=document.getElementById('nv-'+key);if(input)state.manual[key]=input.value;}
 const sky=document.getElementById('nv-sky');if(sky)state.manual.rain=sky.value;
 const other=document.getElementById('occasion-other-text');if(other)state.occasionOther=other.value;
}
function readManualWeather(){
 saveWeatherInputs();const m=state.manual;
 if(m.low.trim()===''){notify('오늘의 최저기온을 입력해 주세요.');document.getElementById('nv-low')?.focus();return null;}
 if(m.high.trim()===''){notify('오늘의 최고기온을 입력해 주세요.');document.getElementById('nv-high')?.focus();return null;}
 const low=Number(m.low),high=Number(m.high);
 if(!Number.isFinite(low)||low < -50||low > 55){notify('최저기온은 -50~55°C 사이로 입력해 주세요.');document.getElementById('nv-low')?.focus();return null;}
 if(!Number.isFinite(high)||high < -50||high > 55){notify('최고기온은 -50~55°C 사이로 입력해 주세요.');document.getElementById('nv-high')?.focus();return null;}
 if(low>high){notify('최저기온이 최고기온보다 높아요. 다시 확인해 주세요.');document.getElementById('nv-low')?.focus();return null;}
 if(!['clear','partly','cloud','rain','snow'].includes(m.rain)){notify('오늘의 날씨를 선택해 주세요.');document.getElementById('nv-sky')?.focus();return null;}
 const rain=m.rain==='rain'||m.rain==='snow',snow=m.rain==='snow';
 // This is a dressing reference value calculated from daily lows/highs, NOT a measured current/feels-like temperature.
 const referenceTemp=low*.48+high*.52;
 const code=snow?71:rain?61:m.rain==='cloud'?3:m.rain==='partly'?2:0;
 return {low,high,temp:referenceTemp,feels:referenceTemp,wind:0,rain,snow,rainProb:null,code,
   manual:true,hasFeels:false,hasLow:true,hasHigh:true,hasWind:false,
   time:`${new Date().toLocaleDateString('sv-SE')}:${low}:${high}:${m.rain}`};
}
function actualOccasion(){
 if(state.occasion!=='other')return state.occasion;
 const t=state.occasionOther.trim();
 if(/장례|조문|빈소|발인/.test(t))return 'funeral';
 if(/결혼|웨딩|하객/.test(t))return 'wedding';
 if(/면접|입사|취업|채용/.test(t))return 'interview';
 if(/출근|회사|사무실|업무/.test(t))return 'office';
 if(/학교|수업|등교/.test(t))return 'school';
 if(/운동|등산|산책|러닝|달리기|헬스/.test(t))return 'exercise';
 if(/여행|이동|출장/.test(t))return 'travel';
 if(/데이트|소개팅/.test(t))return 'date';
 if(/격식|공식|행사|미팅|발표/.test(t))return 'meeting';
 if(/편의점|마트|잠깐|산책로/.test(t))return 'quick';
 return 'other';
}
function eventScore(it,role,occ){
 const t=it.type,c=Number(it.color),dark=[5,6].includes(c),neutral=c<=6;
 let v=0;
 if(occ==='funeral'){
  v+=dark?7:-20;
  if(role==='top')v+=['shirt','blouse','knit','longT'].includes(t)?5:-8;
  if(role==='bottom')v+=['slacks','cottonPants','skirt'].includes(t)?6:-9;
  if(role==='outer')v+=['coat','trench','lightJacket','cardigan'].includes(t)?4:-2;
  if(role==='dress')v+=4;
 }else if(occ==='wedding'||occ==='interview'||occ==='meeting'){
  if(role==='top')v+=['blouse','shirt'].includes(t)?7:['knit','longT','cardigan'].includes(t)?2:-5;
  if(role==='bottom')v+=['slacks','skirt'].includes(t)?7:['cottonPants'].includes(t)?2:-6;
  if(role==='dress')v+=(c===0||c===1)&&occ==='wedding'?-30:5;
  if(role==='outer')v+=['coat','trench','lightJacket','cardigan'].includes(t)?4:-3;
  if(occ==='interview'&&neutral)v+=2;
 }else if(occ==='office'){
  if(role==='top')v+=['shirt','blouse','knit','longT'].includes(t)?4:0;
  if(role==='bottom')v+=['slacks','cottonPants'].includes(t)?5:0;
  if(role==='dress')v+=2;
 }else if(occ==='exercise'){
  if(role==='top')v+=['shortT','longT','hoodie','sweat','fleece'].includes(t)?6:-4;
  if(role==='bottom')v+=['leggings','shorts','cottonPants'].includes(t)?7:-4;
  if(role==='dress')v-=20;
  if(role==='outer'&&t==='windbreaker')v+=5;
 }else if(['travel','quick','school'].includes(occ)){
  if(role==='top')v+=['shortT','longT','sweat','hoodie','knit'].includes(t)?4:0;
  if(role==='bottom')v+=['jeans','cottonPants','leggings'].includes(t)?4:0;
  if(role==='outer'&&['cardigan','windbreaker','lightJacket'].includes(t))v+=2;
 }else if(['date','cafe'].includes(occ)){
  if(role==='top')v+=['blouse','shirt','knit','cardigan'].includes(t)?3:0;
  if(role==='bottom')v+=['slacks','jeans','skirt'].includes(t)?3:0;
  if(role==='dress')v+=4;
 }
 return v;
}
function suitableForOccasion(p,occ){
 const isDark=i=>i&&[5,6].includes(Number(i.color));
 if(occ==='funeral')return (p.isDress?isDark(p.top):isDark(p.top)&&isDark(p.bottom)&&['shirt','blouse','knit','longT'].includes(p.top.type)&&['slacks','cottonPants','skirt'].includes(p.bottom.type)) &&(!p.outer||isDark(p.outer));
 if(occ==='wedding')return p.isDress?![0,1].includes(Number(p.top.color)):['blouse','shirt','knit'].includes(p.top.type)&&['slacks','skirt'].includes(p.bottom.type)&&!([0,1].includes(Number(p.top.color))&&[0,1].includes(Number(p.bottom.color)));
 if(occ==='interview')return p.isDress||['blouse','shirt','knit'].includes(p.top.type)&&['slacks','skirt','cottonPants'].includes(p.bottom.type);
 if(occ==='meeting')return p.isDress||['blouse','shirt','knit','longT'].includes(p.top.type)&&['slacks','skirt','cottonPants'].includes(p.bottom.type);
 if(occ==='exercise')return !p.isDress&&['leggings','shorts','cottonPants'].includes(p.bottom.type)&&['shortT','longT','hoodie','sweat','fleece'].includes(p.top.type);
 return true;
}
function pickRanked(items,target,role,w,occ){return items.map(it=>{const c=category(it.type),thick=Number(it.thick);let score=8-Math.abs(thick-target)*1.3+(it.favorite?1.1:0)+eventScore(it,role,occ),warm=c.warmth;
 if(role==='top'||role==='dress'){score+=-Math.abs((warm+thick*.55)-(target+1))*.68;if(w.feels>=25&&['shortT','blouse'].includes(it.type))score+=2;if(w.feels<=8&&['knit','hoodie','fleece','sweat'].includes(it.type))score+=1.5}
 if(role==='outer'){const needed=w.feels<=0?4:w.feels<=7?3:w.feels<=14?2:1;score-=Math.abs(warm-needed)*2;if(w.wind>=20&&it.type==='windbreaker')score+=1.5;if(w.rain&&it.type==='windbreaker')score+=.8}
 if(role==='bottom'){if(w.feels>=23&&['shorts','skirt'].includes(it.type))score+=2;if(w.feels<=5&&['jeans','cottonPants','slacks'].includes(it.type))score+=1.5}
 if(w.feels<=0&&thick<=2)score-=1.8;if(w.feels>=25&&thick>=4)score-=2;
 return {item:it,score};}).sort((a,b)=>b.score-a.score)}

// 구매할 옷은 현재 옷장에 없는 "종류(type)"만 제안한다.
// 색상이나 두께가 달라도 같은 종류가 한 벌이라도 있다면 신규 구매 후보에서는 제외한다.
function buyingIdeas(w,occ){
 const ownedTypes=new Set(state.items.map(i=>i.type));
 const tops=state.items.filter(i=>category(i.type).role==='top');
 const bottoms=state.items.filter(i=>category(i.type).role==='bottom');
 const outers=state.items.filter(i=>category(i.type).role==='outer');
 const dresses=state.items.filter(i=>category(i.type).role==='dress');
 const ideas=[];
 const isDark=i=>i&&[5,6].includes(Number(i.color));
 const warmLook=w.feels<=0?'두꺼움~아주 두꺼움':w.feels<=10?'두꺼움':w.feels<=18?'보통':w.feels>=25?'아주 얇음~얇음':'얇음~보통';
 function add(types,reason,opt={}){
  // 같은 종류는 물론, 같은 역할의 옷을 한 번에 여러 벌 사도록 유도하지 않는다.
  const type=types.find(t=>CAT[t]&&!ownedTypes.has(t)&&!ideas.some(i=>i.type===t)&&
    !ideas.some(i=>category(i.type).role===category(t).role&&category(t).role!=='accessory'));
  if(!type)return false;
  ideas.push({type,reason,color:opt.color||'',thickness:opt.thickness||warmLook});
  return true;
 }
 // 예절이나 활동에 필요한 옷이 없을 때에만 목적별 구매를 검토한다.
 if(occ==='funeral'){
  const dressed=dresses.some(isDark);
  if(!dressed){
   if(!tops.some(i=>isDark(i)&&['shirt','blouse','knit','longT'].includes(i.type)))
    add(['shirt','blouse','knit','longT'],'조문 시 차분하고 단정한 상의를 갖추는 데 도움이 될 수 있어요.',{color:'블랙·네이비'});
   if(!bottoms.some(i=>isDark(i)&&['slacks','cottonPants','skirt'].includes(i.type)))
    add(['slacks','cottonPants','skirt'],'조문할 때 입을 어두운 색의 단정한 하의가 부족해 보여요.',{color:'블랙·네이비'});
  }
 }else if(occ==='wedding'){
  const suitableDress=dresses.some(i=>![0,1].includes(Number(i.color)));
  if(!suitableDress){
   if(!tops.some(i=>['blouse','shirt','knit'].includes(i.type)))
    add(['blouse','shirt','knit'],'하객 자리에서 활용할 단정한 상의가 아직 없어요.',{color:'은은한 중간색·차분한 색'});
   if(!bottoms.some(i=>['slacks','skirt'].includes(i.type)))
    add(['slacks','skirt'],'하객 코디에 활용할 단정한 하의가 부족해 보여요.',{color:'차분한 중간색'});
  }
 }else if(occ==='interview'||occ==='meeting'){
  if(!dresses.length){
   if(!tops.some(i=>['blouse','shirt','knit'].includes(i.type)))
    add(['shirt','blouse','knit'],'면접이나 격식 있는 일정에 어울리는 깔끔한 상의를 고려할 수 있어요.',{color:'화이트·네이비·차분한 색'});
   if(!bottoms.some(i=>['slacks','skirt','cottonPants'].includes(i.type)))
    add(['slacks','cottonPants','skirt'],'단정한 차림에 어울리는 하의가 부족해 보여요.',{color:'블랙·네이비·그레이'});
  }
 }else if(occ==='exercise'){
  if(!tops.some(i=>['shortT','longT','hoodie','sweat','fleece'].includes(i.type)))
   add(['shortT','longT','sweat'],'움직이기 편한 상의가 없다면 고려해 보세요.',{color:'취향에 맞는 색'});
  if(!bottoms.some(i=>['leggings','shorts','cottonPants'].includes(i.type)))
   add(['leggings','cottonPants','shorts'],'활동하기 편한 하의가 필요할 수 있어요.',{color:'취향에 맞는 색'});
 }
 // 날씨 조건: 이미 가진 의류로 충분하면 구매를 권하지 않는다.
 const needsWarmTop=w.feels<=8;
 const hasWarmTop=tops.some(i=>['knit','fleece','sweat','hoodie'].includes(i.type)&&Number(i.thick)>=3||Number(i.thick)>=4);
 if(needsWarmTop&&!hasWarmTop&&!dresses.some(i=>Number(i.thick)>=4))
  add(['knit','sweat','fleece','hoodie','longT'],'오늘처럼 쌀쌀한 날 겹쳐 입을 따뜻한 상의가 부족할 수 있어요.');
 const hot=w.feels>=26;
 if(hot&&tops.length&&!tops.some(i=>['shortT','blouse'].includes(i.type)&&Number(i.thick)<=2))
  add(['shortT','blouse'],'더운 날 부담 없이 입을 얇은 상의가 없다면 고려해 보세요.',{thickness:'아주 얇음~얇음'});
 const needsOuter=w.feels<=18||(w.low<=12&&w.high-w.low>=8);
 const warmEnoughOuter=outers.some(i=>{
  const warm=category(i.type).warmth,th=Number(i.thick);
  if(w.feels<=0)return warm>=4&&th>=3;
  if(w.feels<=8)return warm>=3&&th>=2;
  if(w.feels<=16)return warm>=1&&th>=2;
  return true;
 });
 if(needsOuter&&!warmEnoughOuter){
  const picks=w.feels<=0?['longPadding','shortPadding','coat']:w.feels<=8?['coat','shortPadding','longPadding']:['lightJacket','trench','cardigan','windbreaker'];
  add(picks,'현재 가진 겉옷만으로는 오늘 기온에 대응하기 어려울 수 있어요. 새로운 옷보다 빌리거나 겹쳐 입는 방법도 먼저 생각해 보세요.');
 }
 if(!bottoms.length&&!dresses.length)
  add(w.feels<=10?['jeans','slacks','cottonPants']:['cottonPants','jeans','slacks','shorts'],'기존 옷장에서 오늘 코디에 활용할 하의가 없어요.');
 else if(w.feels<=3&&bottoms.length&&!dresses.length&&!bottoms.some(i=>['jeans','slacks','cottonPants'].includes(i.type)&&Number(i.thick)>=2))
  add(['jeans','cottonPants','slacks'],'추운 날 활용할 긴바지가 부족할 수 있어요.');
 // 우산·목도리·장갑도 동일한 중복 구매 금지 원칙을 적용한다.
 if((w.rain||w.snow)&&!ownedTypes.has('umbrella'))
  add(['umbrella'],'오늘은 비나 눈이 와요. 이미 집에 공용 우산이 있다면 새로 살 필요는 없어요.',{thickness:'해당 없음'});
 if(w.feels<=0||w.low<=-2){
  if(!ownedTypes.has('scarf'))add(['scarf'],'매우 추운 날에는 목을 따뜻하게 보호하는 데 도움이 돼요. 집에 있는 소품부터 활용해 보세요.');
  if(!ownedTypes.has('gloves'))add(['gloves'],'손이 시릴 만큼 추울 때 챙기면 좋아요. 집에 있다면 추가 구매는 필요하지 않아요.');
 }
 return ideas.slice(0,3);
}
function weatherSummary(w){
 const sky=wcode(w.code)[0];
 const scene={맑음:'맑은 날',비:'비가 오는 날',눈:'눈이 오는 날',흐림:'흐린 날','구름 조금':'구름이 조금 낀 날',안개:'안개가 낀 날'}[sky]||`${sky} 날`;
 return `오늘은 ${scene}이고 최저 ${w.low}°C, 최고 ${w.high}°C예요.`;
}
function occasionStyle(occ){
 const map={
  funeral:'어두운 색과 단정한 실루엣을 우선했어요',
  wedding:'차분하면서도 격식 있는 옷을 먼저 살펴봤어요',
  interview:'깔끔하고 신뢰감 있는 인상을 주는 단정한 조합을 우선했어요',
  meeting:'너무 캐주얼하지 않은 단정한 옷을 먼저 살펴봤어요',
  office:'단정함과 활동 편의성을 함께 고려했어요',
  school:'편하게 오래 입을 수 있는 조합을 고려했어요',
  date:'분위기를 살리면서도 편하게 활동할 수 있는 옷을 골랐어요',
  quick:'과하게 차려입기보다 편안한 옷을 우선했어요',
  travel:'움직이기 편하고 온도 변화에 대응할 수 있는 옷을 고려했어요',
  exercise:'움직이기 편하도록 활동성을 우선했어요',
  cafe:'오래 걷거나 앉아 있어도 편한 옷을 고려했어요',
  other:'무난하게 활용할 수 있는 옷을 우선했어요'
 };
 return map[occ]||map.other;
}
function temperatureStyle(w){
 const gap=w.high-w.low;
 const base=w.high<=5?'하루 종일 추울 수 있어 보온성이 높은 옷이 필요해요':w.low<0?'최저기온이 영하권이라 아침저녁 보온이 특히 중요해요':w.low<=3?'아침저녁에는 기온이 꽤 내려가서 보온에 신경 쓰셔야 해요':w.high>=28?'낮에는 더울 수 있어 통기성이 좋은 얇은 옷이 유리해요':w.high<=15?'비교적 쌀쌀한 날이라 겹쳐 입는 편이 좋아요':'너무 덥거나 춥지 않도록 두께를 조절하는 게 좋아요';
 return base+(gap>=9?'. 게다가 일교차가 커서 겉옷을 벗고 입을 수 있으면 더 좋아요.':'.');
}
function precipitationStyle(w){
 return w.snow?'눈 소식도 있으니 미끄러운 길과 젖는 옷에 주의하고, 우산이 있다면 챙겨 주세요.':w.rain?'비가 올 수 있으니 젖기 쉬운 옷을 조심하고, 우산이 있다면 챙겨 주세요.':'외출 시간의 실제 날씨도 한 번 확인해 주세요.';
}
function outfitReason(w,occ,label,pick){
 const parts=[pick.top,pick.bottom,pick.outer].filter(Boolean).map(i=>`${nameOf(i)}(두께 ${thicknessLabel(i)})`);
 const extra=(w.feels<=8&&pick.top&&(['shortT','blouse','shirt'].includes(pick.top.type)||Number(pick.top.thick)<=2)&&!pick.outer)?' 다만 따뜻한 겉옷이 없는 조합이라 실제로는 추울 수 있어요. 외출 시간이 춥다면 보온용 겉옷을 빌리는 방법도 고려해 보세요.':'';
 return `${weatherSummary(w)} ${label} 일정에는 ${occasionStyle(occ)}. ${temperatureStyle(w)} 그래서 옷장에 있는 ${parts.join(' · ')} 조합을 추천해 드려요!${extra} ${precipitationStyle(w)}`;
}
function noOutfitReason(w,occ,label,missing){
 return `${weatherSummary(w)} ${label} 일정에는 ${occasionStyle(occ)}. ${temperatureStyle(w)} 다만 ${missing} 지금 등록된 옷으로는 적절한 코디를 완성하기 어려워요. 옷장에 없는 옷을 임의로 추천하지는 않을게요. ${precipitationStyle(w)}`;
}
function shoppingContext(w,occ,label){
 return `${weatherSummary(w)} ${label} 일정에는 ${occasionStyle(occ)}. ${temperatureStyle(w)}`;
}
function shoppingRecommendations(w,occ,label){
 const context=shoppingContext(w,occ,label);
 const ideas=buyingIdeas(w,occ).map(idea=>({...idea,reason:`${context} ${category(idea.type).name} 구매를 고려한 이유는 ${idea.reason} 단, 같은 종류를 이미 가지고 계시다면 구매를 추천하지 않아요.`}));
 const noBuyReason=`${context} ${precipitationStyle(w)} 오늘의 날씨와 ${label} 일정에 맞춰 옷장을 살펴봤는데, 지금 꼭 새로 구매해야 할 옷 종류는 찾지 못했어요. 이미 가지고 계신 옷부터 활용해 보세요!`;
 return {ideas,noBuyReason};
}
function buyingCard(result){
 const ideas=result.buyIdeas||[];
 return `<section class="surface pad shopping-result" aria-label="구매를 고려할 옷"><div class="result-head"><div class="result-hero-icon">🛍️</div><div><span class="eyebrow">WARDROBE GAP CHECK</span><h3 style="font-size:18px;margin:3px 0">살 옷도 확인해 볼까요?</h3></div></div><p class="shopping-lead">날씨와 외출 목적에 맞춰 부족한 옷만 살펴봤어요. <b>옷장에 같은 종류가 한 벌이라도 있으면 색상·두께와 관계없이 구매 추천에서 제외</b>했어요.</p>${ideas.length?`<div class="shopping-list">${ideas.map(i=>`<div class="shopping-suggestion"><span class="shopping-emoji" aria-hidden="true">${category(i.type).emoji}</span><div class="shopping-copy"><span class="shopping-name">${safe(category(i.type).name)}</span><p class="shopping-detail">추천 두께: ${safe(i.thickness)}${i.color?' · 추천 색상: '+safe(i.color):''}</p><p class="shopping-why">${safe(i.reason)}</p></div></div>`).join('')}</div>`:`<div class="shopping-no-buy"><b>🌿 지금은 새 옷을 추천하지 않을게요!</b><br>${safe(result.noBuyReason||'지금 가지고 계신 옷으로도 충분해 보여요. 새로운 옷을 구매하기보다 기존 옷부터 활용해 보세요!')}</div>`}<div class="shopping-sdgs">💚 꼭 구매하셔야 한다는 의미는 아니에요. 기존 옷을 활용하거나 빌려 입고, 정말 필요한 경우에만 구매를 고려해 주세요. 이렇게 불필요한 소비를 줄이는 행동은 SDG 12와도 연결돼요.</div></section>`;
}
function recommend(){
 const w=readManualWeather();if(!w)return;state.weather=w;
 if(!state.occasion){notify('오늘 어디 가는지 외출 목적을 선택해 주세요.');return;}
 if(state.occasion==='other'&&!state.occasionOther.trim()){notify('기타 외출 목적을 직접 적어 주세요.');document.getElementById('occasion-other-text')?.focus();return;}
 const occ=actualOccasion(),label=state.occasion==='other'?state.occasionOther.trim():OCCASIONS.find(x=>x[0]===state.occasion)?.[2]||'외출';
 const shopping=shoppingRecommendations(w,occ,label);
 const tops=state.items.filter(x=>category(x.type).role==='top'),dresses=state.items.filter(x=>category(x.type).role==='dress'),bottoms=state.items.filter(x=>category(x.type).role==='bottom'),outers=state.items.filter(x=>category(x.type).role==='outer');
 if((!tops.length||!bottoms.length)&&!dresses.length){state.rec={top:null,bottom:null,outer:null,suitable:false,reason:noOutfitReason(w,occ,label,'상의·하의 또는 원피스가 충분히 없어서'),warning:'내 옷장에서 상의와 하의를 추가해 주세요.',buyIdeas:shopping.ideas,noBuyReason:shopping.noBuyReason};render();notify('상의와 하의 또는 원피스를 등록해 주세요.');return;}
 const target=w.feels<=0?5:w.feels<=8?4:w.feels<=16?3:w.feels<=23?2:1,
 rankedTop=pickRanked(tops,target,'top',w,occ),rankedBottom=pickRanked(bottoms,Math.max(1,target-1),'bottom',w,occ),needOuter=w.feels<=18 || (w.low<=12&&w.high-w.low>=8),
 rankedOuter=needOuter?pickRanked(outers,w.feels<=4?5:w.feels<=12?3:2,'outer',w,occ):[];
 let choices=[];
 for(const t of rankedTop.slice(0,10))for(const b of rankedBottom.slice(0,10))for(const o of (rankedOuter.length?rankedOuter.slice(0,6):[null])){
   const id=[t.item.id,b.item.id,o?.item.id||'none'].join(':');choices.push({top:t.item,bottom:b.item,outer:o?.item||null,id,score:t.score+b.score+(o?.score||0),isDress:false});
 }
 for(const d of pickRanked(dresses,target,'dress',w,occ).slice(0,8))for(const o of (rankedOuter.length?rankedOuter.slice(0,6):[null])){
  choices.push({top:d.item,bottom:null,outer:o?.item||null,id:[d.item.id,'dress',o?.item.id||'none'].join(':'),score:d.score+8+(o?.score||0),isDress:true});
 }
 choices=choices.filter(p=>suitableForOccasion(p,occ));choices.sort((a,b)=>b.score-a.score);
 if(!choices.length){
  const guide=occ==='funeral'?'장례식에는 어두운 색의 단정한 상의와 하의가 필요해요.':occ==='wedding'?'결혼식 하객이라면 깔끔한 블라우스·셔츠와 슬랙스·치마 또는 흰색 계열이 아닌 원피스가 좋아요.':occ==='interview'?'면접에는 셔츠나 블라우스와 슬랙스 같은 단정한 조합이 좋아요.':occ==='exercise'?'운동할 때는 편하게 움직일 수 있는 상의·하의를 우선해요.':'격식에 맞는 단정한 상의·하의나 원피스를 먼저 등록해 주세요.';
  state.rec={suitable:false,top:null,bottom:null,outer:null,reason:noOutfitReason(w,occ,label,'외출 목적과 기온에 어울리는 조합이 부족해서'),warning:guide,buyIdeas:shopping.ideas,noBuyReason:shopping.noBuyReason};render();return;
 }
 const key=`${state.items.map(x=>[x.id,x.favorite].join(':')).join(',')}:${w.time}:${Math.round(w.feels)}:${occ}:${label}`;
 if(state.recKey!==key){state.recKey=key;state.recHistory=[]}
 let available=choices.filter(x=>!state.recHistory.includes(x.id));if(!available.length){state.recHistory=[];available=choices;}
 const pool=available.slice(0,Math.min(6,available.length)),pick=pool[Math.floor(Math.random()*pool.length)];
 state.recHistory.push(pick.id);
 if(state.rec&&pick.id===state.rec.id&&choices.length===1)notify('현재 조건에 맞는 코디가 한 가지뿐이에요.','info');
 const cold=w.feels<=0||(w.hasLow&&w.low<=-2),scarf=cold?state.items.filter(x=>x.type==='scarf').sort((a,b)=>b.thick-a.thick)[0]:null,gloves=cold?state.items.filter(x=>x.type==='gloves').sort((a,b)=>b.thick-a.thick)[0]:null,umbrella=(w.rain||w.snow)?state.items.find(x=>x.type==='umbrella'):null;
 const reason=outfitReason(w,occ,label,pick);
 const warning=[];if(needOuter&&!pick.outer)warning.push('날씨에 맞는 겉옷이 필요할 수 있지만 등록된 겉옷이 없어요.');if(cold&&(!scarf||!gloves))warning.push(`추위에 대비할 ${[!scarf?'목도리':null,!gloves?'장갑':null].filter(Boolean).join('·')}이 옷장에 없어요.`);if((w.rain||w.snow)&&!umbrella)warning.push('비·눈에 대비할 우산이 옷장에 없어요.');if(w.feels<=3&&pick.bottom&&['shorts','skirt'].includes(pick.bottom.type))warning.push('추운 날씨에는 하의가 충분히 따뜻한지 확인해 주세요.');
 state.rec={...pick,suitable:true,scarf,gloves,umbrella,reason,warning:warning.join(' '),occasionLabel:label,buyIdeas:shopping.ideas,noBuyReason:shopping.noBuyReason};render();
}
function careInstructions(item,syms,mode,inputs={}){
 if(item.type==='umbrella'){
  const sections=[], warnings=['우산은 의류용 세탁기·의류관리기에 넣지 마세요. 제조사 안내가 있으면 우선해 주세요.'];
  const add=(title,...steps)=>sections.push({title,steps});
  const base=['우산의 물기를 털고, 안전한 곳에서 완전히 펼쳐 통풍시켜 주세요.','우산 천·금속 살대·손잡이의 변색과 녹을 확인해 주세요.'];
  if(mode==='styler'){add('의류관리기 사용','우산은 스타일러·에어드레서에 넣어 관리하는 품목이 아니에요.','우산 천은 젖은 천으로 조심스럽게 닦고 펼쳐서 완전히 말리는 것이 좋습니다.');}
  else if(mode==='compare'){add('다른 옷과 세탁','우산은 다른 의류와 함께 세탁기에 넣지 마세요.','함께 세탁할 옷은 우산을 제외하고 다시 선택해 주세요.');}
  else if(mode==='stain'){add('우산의 얼룩 관리','물기가 있다면 먼저 털어내고 부드러운 천으로 오염을 가볍게 닦아 주세요.','우산 천의 발수 코팅을 손상시킬 수 있는 강한 세제·솔질·표백제는 피하고 제조사 안내를 확인해 주세요.',...base);}
  else if(mode==='store'){add('우산 보관하기',...base,'젖은 상태로 접어서 장기간 보관하지 마세요. 손잡이와 살대가 완전히 마른 뒤 접어 보관해 주세요.');}
  else {add('우산 관리 방법','우산을 세탁기에 넣지 말고, 천 부분은 부드러운 천으로 오염을 조심스럽게 닦아 주세요.',...base,'발수 코팅 손상과 금속 녹을 예방하도록 고온·강한 세제를 피해주세요.');}
  return {verdict:'우산은 의류와 별도로 관리해 주세요',summary:'우산은 세탁표시가 아니라 재질과 발수 코팅을 고려해야 해요. 옷처럼 세탁기에 넣지 말고 천과 살대를 각각 관리해 주세요.',sections,warnings};
 }
 const fName=fabricLabel(item), cName=category(item.type).name;
 const water=syms.wash||'washUnknown', bleach=syms.bleach||'bleachUnknown', dry=syms.dry||'dryUnknown', iron=syms.iron||'ironUnknown';
 const noWater=water==='noWash',unknownWater=water==='washUnknown',delicate=isDelicateFabric(item),sections=[],warnings=[];
 const s=(title,...steps)=>sections.push({title,steps:steps.filter(Boolean)});
 let verdict='';let summary='';
 const sensitive=isSensitiveFabric(item);
 const maxTemp=water==='wash40'?40:water==='wash30'||water==='washGentle'?30:null;
 const washRule=noWater?'물세탁이 금지되어 있으므로 가정에서 물에 담그거나 젖은 세제로 처리하지 마세요.':unknownWater?'물세탁 가능 여부가 확인되지 않았어요. 세탁기 사용을 결정하지 말고 제조사 관리택이나 전문 세탁소에서 확인해 주세요.':water==='hand'?'손세탁 표시가 있어요. 강하게 비비거나 비틀어 짜지 않고 부드럽게 눌러 세탁해 주세요.':`${maxTemp}°C를 넘지 않는 물을 사용하고, ${water==='washGentle'?'약한 세탁 코스로 세탁망에 넣어 주세요.':'의류 소재와 색상에 맞는 세탁 코스를 사용해 주세요.'}`;
 const dryRule=dry==='dryFlat'?'평평한 건조대에서 형태를 잡아 뉘어 말려 주세요.':dry==='dryShade'?'직사광선을 피해 그늘에서 건조해 주세요.':dry==='dryHang'?'통풍이 잘되는 곳에 걸어 말려 주세요.':dry==='noTumble'?'회전식 건조기는 금지되어 있어요. 의류 라벨의 자연건조 방법을 확인해 주세요.':dry==='dryLow'?'건조기를 사용한다면 저온 코스를 넘지 않도록 해 주세요.':dry==='dryNormal'?'회전식 건조가 허용돼요. 과도한 건조로 옷감이 상하지 않게 주의해 주세요.':'건조기 사용 가능 여부가 확인되지 않았어요. 높은 열을 피하고 표시를 확인해 주세요.';
 const bleachRule=bleach==='bleachNo'?'염소계·산소계 표백제 모두 사용하지 마세요.':bleach==='bleachOxygen'?'표백이 꼭 필요하면 산소계 표백제만 제품 사용 조건에 맞게 사용해 주세요.':bleach==='bleachYes'?'표백이 허용되더라도 소재·염색과 제품 설명을 확인해 주세요.':'표백 허용 여부를 모르므로 표백제 사용은 보류해 주세요.';
 const ironRule=iron==='noIron'?'다림질 금지 표시이므로 직접 다림질하지 마세요.':iron==='ironLow'?'다림질이 필요하다면 낮은 온도에서 천을 덧대어 조심스럽게 시험해 주세요.':iron==='ironMedium'?'중온을 넘지 말고 안쪽에서 짧게 시험한 뒤 다림질해 주세요.':iron==='ironHigh'?'고온이 허용되지만 장식·코팅이 있는 부분은 따로 확인해 주세요.':'다림질 허용 여부가 불명확해요. 고온과 직접 스팀을 피해주세요.';
 if(sensitive)warnings.push(`${fName} 소재는 수축·변색·변형에 주의해 주세요. 강한 마찰이나 고온 처리를 피하는 것이 안전해요.`);
 if(noWater&&syms.professional==='noDryClean')warnings.push('물세탁과 드라이클리닝이 모두 금지되어 있어요. 제조사에 별도 관리 방법을 문의해 주세요.');
 if(mode==='wash'){
  summary=`${fName} ${cName}의 세탁택을 기준으로 세탁 전 준비부터 건조까지 순서대로 안내해 드릴게요. ${noWater?'가정에서 물세탁하지 않는 것이 우선입니다.':unknownWater?'세탁 허용 여부부터 확인하는 것이 중요해요.':'물의 온도와 코스를 지키는 것이 중요해요.'}`;
  verdict=noWater?'물세탁하지 마세요':unknownWater?'세탁 허용 여부부터 확인하세요':water==='hand'?'손세탁 표시가 있어요':`최대 ${maxTemp}°C · ${water==='washGentle'?'약한 세탁':'물세탁 가능'}`;
  s('① 세탁 전', '주머니를 비우고 얼룩·손상·단추·지퍼 상태를 확인해 주세요.', '흰색·밝은색과 진한 색상을 나누고, 새 옷이나 물 빠짐이 의심되는 옷은 따로 세탁해 주세요.');
  s('② 세탁하기',washRule,noWater?'드라이클리닝 허용 표시가 있는 경우에는 전문 세탁소에 세탁택을 함께 보여 주세요.':`소재에 맞는 세제를 적정량 사용해 주세요. ${delicate?'울·실크 전용 세제 등 적합한 세제인지 확인해 주세요.':'세제의 권장량을 넘기지 않는 것이 좋아요.'}`,bleachRule);
  s('③ 건조·마무리',dryRule,ironRule,delicate?'젖은 니트 등은 무게로 늘어날 수 있으니 세탁택에서 허용한 건조 방법과 옷의 형태를 함께 고려해 주세요.':'완전히 마른 뒤 보관하고, 남은 얼룩이 있으면 고온 건조나 다림질을 피해주세요.');
 }else if(mode==='stain'){
  const stain=inputs.stain||'food',fresh=inputs.age==='fresh';
  const names={food:'음식물',coffee:'커피·음료',oil:'기름',makeup:'화장품',ink:'잉크',blood:'혈액',mud:'흙·진흙',scorch:'그을림·태움'};
  const n=names[stain]||'얼룩';
  summary=`${fName} ${cName}에 생긴 ${n} 자국을 관리해 볼게요. ${fresh?'얼룩이 생긴 직후라면 번지지 않게 먼저 처리해 주세요.':'시간이 지난 얼룩은 이미 고착됐을 수 있으니 무리하게 문지르지 마세요.'}`;
  s('① 먼저 할 일',stain==='mud'?'진흙은 더 문지르지 말고 마른 후 표면의 흙을 가볍게 털어내 주세요.':stain==='scorch'?'더 이상 열을 가하지 말고 섬유가 녹거나 탄 흔적이 있는지 확인해 주세요.':'깨끗한 마른 천으로 바깥에서 안쪽으로 가볍게 눌러 번짐을 줄여 주세요.','옷의 소재·세탁표시를 확인하고, 색이 빠지는지 눈에 잘 띄지 않는 부분을 먼저 시험해 주세요.');
  if(stain==='scorch'){
   verdict='탄 부분은 세탁으로 복원하기 어려울 수 있어요';
   s('② 해결 방법','진짜로 섬유가 타거나 녹았다면 얼룩 제거제가 아니라 수선 여부를 확인해 주세요.','화학 약품이나 고온으로 더 처리하면 손상이 커질 수 있어요. 의류 수선점에 상담해 보세요.');
  }else if(noWater||unknownWater||sensitive){
   verdict='물·세제 전처리 전에 확인이 필요해요';
   s('② 소재 손상을 피하는 방법',washRule,'물이 남아 있거나 얼룩이 넓게 퍼지면 무리하게 지우지 말고 전문 세탁소에 얼룩 종류와 발생 시점을 알려 주세요.');
  }else{
   verdict='세탁표시를 지키며 부분 세척을 시도할 수 있어요';
   const stainAdvice={
    food:'음식물이 묻어 있다면 덩어리를 조심스럽게 제거하고, 기름기가 있는지 확인한 뒤 소량의 적합한 세제로 부분 세척해 주세요.',
    coffee:'세탁이 허용된 부위에 한해 차가운 물을 얼룩 뒷면에서 천천히 흘려보내고, 필요하면 의류용 세제로 부드럽게 처리해 주세요.',
    oil:'남은 기름을 흡수한 뒤, 소재와 세탁표시가 허용하는 세제를 소량 사용해 기름을 풀어 주세요. 강하게 비비지 마세요.',
    makeup:'화장품이 굳어 있으면 조심히 걷어내고, 물세탁 가능한 소재에 한해 적합한 세제로 작은 부분부터 시험해 주세요.',
    ink:'잉크 종류별로 필요한 용제가 달라요. 알코올이나 강한 제거제를 바로 사용하지 말고 제품 제조사의 얼룩 제거법 또는 전문 세탁을 확인해 주세요.',
    blood:'뜨거운 물을 쓰면 단백질 얼룩이 고착될 수 있어요. 찬물을 사용해 얼룩 뒷면부터 부드럽게 헹궈 주세요.',
    mud:'마른 흙을 털어낸 뒤, 남은 흔적에 소재에 맞는 세제를 소량 사용해 가볍게 처리해 주세요.'
   };
   s('② 얼룩별 해결 방법',stainAdvice[stain]||'옷감에 적합한 세척 방법을 확인해 주세요.',washRule,bleachRule);
  }
  s('③ 마무리하기','얼룩이 남아 있다면 고온 건조기나 다리미로 열을 가하지 마세요.',dryRule,'완전히 건조한 뒤 얼룩과 색 변화를 다시 확인해 주세요.');
  if(stain==='ink')warnings.push('잉크에는 다양한 성분이 있어요. 가정용 알코올·용제 사용을 일괄 권장하지 않습니다.');
  if(stain==='blood')warnings.push('혈액 얼룩에 뜨거운 물은 사용하지 않는 것이 중요해요.');
 }else if(mode==='store'){
  const long=inputs.storage==='long';
  const fold=['knit','cardigan','sweat','hoodie','fleece','scarf'].includes(item.type)||['wool','pureWool','cashmere'].some(k=>hasFabric(item,k));
  const storeShape=fold?'옷을 접어 넓은 선반에 놓아 주세요. 특히 니트류는 장시간 옷걸이에 걸면 어깨가 늘어날 수 있어요.':item.type==='shortPadding'||item.type==='longPadding'?'패딩의 충전재가 눌리지 않도록 충분한 공간을 확보하고, 제조사 보관 지침을 확인해 주세요.':'깨끗한 옷걸이나 선반으로 형태를 유지하고, 무게가 한쪽에 쏠리지 않도록 해 주세요.';
  summary=`${fName} ${cName}을 ${long?'다음 계절까지':'일상적으로'} 보관하시는군요. 먼지와 습기를 줄이고 옷의 형태를 지키는 것이 핵심이에요.`;
  verdict=fold?'접어서 보관하는 편을 추천해요':'통풍과 형태 유지를 우선해 주세요';
  s('① 보관 전 준비','남은 얼룩·땀·습기를 확인하고 세탁택에 맞춰 필요한 세탁이나 전문 세탁을 마쳐 주세요.', '완전히 건조된 뒤에만 옷장에 넣어 주세요. 습기가 남으면 냄새와 곰팡이가 생길 수 있어요.');
  s('② 접기·걸기',storeShape,long?'가급적 통풍되는 커버나 수납 공간을 활용하고, 젖은 상태로 밀봉하지 마세요.':'서로 너무 빽빽하게 쌓지 말고 쉽게 꺼낼 수 있게 정리해 주세요.');
  s('③ 습도·환경 관리','습한 벽이나 직사광선을 피하고, 옷장과 방을 주기적으로 환기해 주세요.',long?'계절이 바뀌는 동안 가끔 꺼내 곰팡이·냄새·벌레 흔적을 점검해 주세요.':'젖은 우산이나 젖은 세탁물과 같이 보관하지 않는 것이 좋아요.');
 }else if(mode==='styler'){
  const device={lg:'LG 스타일러',samsung:'삼성 에어드레서',other:'의류관리기',unknown:'제품 정보가 없는 의류관리기'}[inputs.device]||'의류관리기';
  const goal={fresh:'탈취·냄새 관리',wrinkle:'구김 완화',dry:'건조',gentle:'섬세 의류 관리'}[inputs.goal]||'의류 관리';
  summary=`${device}${inputs.model?`(${inputs.model})`:''}에서 ${fName} ${cName}의 ${goal}를 하려는 경우예요. 세탁표시만으로 기기 사용 가능 여부를 단정할 수는 없으니 해당 기종의 코스 안내가 중요해요.`;
  verdict='기기별 사용설명서를 확인한 후 코스를 선택해 주세요';
  s('① 옷 상태 확인','오염·얼룩이 있다면 의류관리기 사용만으로 제거된다고 생각하지 마세요. 필요한 세탁을 먼저 해주세요.',`이 옷의 세탁택 정보: ${selectedCareLabels(syms)}. ${noWater?'물세탁 금지가 스팀 사용 금지와 반드시 같은 뜻은 아니지만, 스팀 허용을 의미하지도 않아요.':'세탁 허용 여부와 별개로 스팀·열·회전 방식의 제한을 확인해야 해요.'}`);
  s('② 사용할 코스 확인',`해당 ${device} 제품의 공식 설명서에서 소재별 허용 여부와 '${goal}'에 맞는 코스를 확인해 주세요.`,sensitive?'실크·울·혼방 등 민감한 섬유는 변형 가능성이 있으므로, 전용 코스가 명시되어 있는지 확인해 주세요.':'버클·가죽 장식·접착 소재나 특수 코팅이 있는지 살펴보고 해당 기기의 제한 사항을 확인해 주세요.');
  s('③ 사용 후','기기의 권장 수납량·사용 시간을 지키고, 종료 후 옷의 형태와 건조 상태를 확인해 주세요.','의류관리기는 세탁이나 얼룩 제거를 완전히 대신하지 않아요.');
  warnings.push('이 서비스는 기기 모델의 실제 코스 제공 여부를 조회하지 않습니다. 허용 여부를 확인할 수 없으면 실행하지 마세요.');
 }else if(mode==='compare'){
  const others=(inputs.compareIds||[]).map(id=>state.items.find(x=>x.id===id)).filter(Boolean);
  const all=[item,...others];
  let problems=[],unknown=[],cautions=[];
  for(const it of all){
   const lab=it.careSymbols, name=nameOf(it);
   if(!validCareSymbols(lab)){unknown.push(`${name}: 세탁기호가 등록되지 않았어요.`);continue;}
   if(['noWash','hand'].includes(lab.wash))problems.push(`${name}: ${lab.wash==='noWash'?'물세탁 금지':'손세탁 전용'} 표시가 있어 함께 세탁기에 넣기 어려워요.`);
   if(lab.wash==='washUnknown')unknown.push(`${name}: 물세탁 가능 여부를 알 수 없어요.`);
  }
  const known=all.filter(it=>validCareSymbols(it.careSymbols));
  const lowMax=Math.min(...known.map(it=>it.careSymbols.wash==='wash40'?40:it.careSymbols.wash==='wash30'||it.careSymbols.wash==='washGentle'?30:Infinity));
  if(known.some(it=>isDelicateFabric(it)||isSensitiveFabric(it)||it.careSymbols.wash==='washGentle'))cautions.push('민감 소재 또는 약한 세탁 표시가 포함되어 있어요. 일반 세탁 코스를 함께 적용하지 마세요.');
  const bright=all.some(it=>['화이트','아이보리'].includes(PALETTE[it.color]?.[0]));
  const dark=all.some(it=>['블랙','네이비','브라운','레드'].includes(PALETTE[it.color]?.[0]));
  if(bright&&dark)cautions.push('밝은색 옷과 어두운색 옷이 섞여 있어 이염 가능성이 있어요. 분리 세탁을 권해요.');
  if(all.some(it=>it.type==='shortPadding'||it.type==='longPadding'))cautions.push('패딩은 충전재·부피·관리표시가 달라 다른 옷과 함께 세탁하기보다 별도 관리가 안전해요.');
  if(all.some(it=>it.type==='umbrella'))problems.push('우산은 의류와 함께 세탁하는 품목이 아니에요.');
  if(problems.length||cautions.length||unknown.length){verdict=problems.length?'함께 세탁하지 않는 편이 안전해요':'세탁 조건이 불확실하거나 주의가 필요해요';}
  else verdict='조건상 큰 충돌은 없지만, 색 빠짐을 추가 확인해 주세요';
  summary=`${all.map(nameOf).join(' · ')}의 관리조건을 비교했어요. ${problems.length?'물세탁 제한이 있는 옷부터 분리해야 해요.':unknown.length?'일부 옷은 라벨을 확인하지 못해 함께 세탁해도 된다고 확답할 수 없어요.':cautions.length?'색상이나 소재 때문에 분리 세탁이 더 안전해 보여요.':'등록된 세탁조건은 크게 충돌하지 않지만 이염 가능성까지 사라지는 것은 아니에요.'}`;
  s('① 비교한 옷',...all.map(it=>`${nameOf(it)} · ${fabricLabel(it)} · ${validCareSymbols(it.careSymbols)?selectedCareLabels(it.careSymbols):'세탁표시 미등록'}`));
  s('② 결과와 이유',...problems,...unknown,...cautions,...(!problems.length&&!unknown.length&&!cautions.length?['라벨 조건이 유사해도 새 옷의 염료 이염이나 장식 손상 위험은 남아 있어요. 처음 세탁하는 옷은 따로 세탁하는 것이 안전해요.']:[]));
  s('③ 안전하게 세탁하려면','함께 세탁하기 전에 각 옷의 라벨과 색 빠짐 여부를 확인해 주세요.',Number.isFinite(lowMax)?`모두 함께 물세탁이 허용된다는 전제라면, 확인된 라벨 중 가장 낮은 최대 허용 수온은 ${lowMax}°C예요. 이것이 함께 세탁해도 안전하다는 보증은 아니에요.`:'물세탁 허용 온도를 하나로 확정할 수 없으니 임의로 코스를 정하지 마세요.','물세탁 금지·손세탁·민감 소재는 별도 관리해 주세요.');
 }
 if(!sections.length)s('관리 방법','옷의 라벨을 확인하고 소재에 맞게 관리해 주세요.');
 return {summary,verdict,sections,warnings};
}
function disposalInstructions(item,condition){
 const t=item.type, itemName=category(t).name;
 if(t==='umbrella'){
  if(condition==='separate')return {
   emoji:'♻️',title:'재질별로 분리배출하세요',
   summary:'우산을 안전하게 분리할 수 있다면 금속, 플라스틱, 천 등을 재질에 맞게 나눠 주세요. 우산은 일반 의류수거함 대상이 아닙니다.',
   steps:['끝부분이 날카로우므로 안전하게 분해할 수 있는지 먼저 확인해 주세요.','분리한 금속 살대는 고철류 배출 기준에 맞춰 배출해 주세요.','재활용 가능한 플라스틱·비닐류는 오염 여부 등 품목별 분리배출 기준을 확인해 주세요.','재활용이 어려운 우산 천과 혼합재질 부품은 일반 종량제봉투에 넣어 주세요.'],
   alternative:'안전하게 분리하기 어렵다면 무리하지 마세요. 종량제봉투에 들어가는지에 따라 일반 종량제봉투 또는 대형폐기물 배출을 선택해 주세요.'
  };
  if(condition==='large')return {
   emoji:'📏',title:'대형폐기물 배출을 이용하세요',
   summary:'재질별 분리가 어렵고 종량제봉투에도 담기 어려운 우산은 대형폐기물 배출 경로를 안내해 드려요.',
   steps:['우산을 접고 날카로운 끝부분은 안전하게 감싸 주세요.','지자체의 대형폐기물 신고·접수 절차에서 우산 품목을 확인해 주세요.','접수 후 안내된 배출 장소와 방법에 따라 내놓아 주세요.'],
   alternative:'지역에 따라 우산을 별도 대형폐기물로 지정하기도 하므로 해당 지역 기준이 우선 적용됩니다.'
  };
  return {
   emoji:'🗑️',title:'일반 종량제봉투에 배출하세요',
   summary:'우산을 안전하게 분해하기 어렵지만 일반 종량제봉투에 담을 수 있는 크기라면 종량제봉투 배출을 기본으로 안내해 드려요.',
   steps:['우산을 접고 살대 등 날카로운 끝부분을 안전하게 감싸 주세요.','종량제봉투가 찢어지지 않도록 담고 입구를 묶어 주세요.','일반 생활쓰레기 배출 방식에 맞춰 내놓아 주세요.'],
   alternative:'다만 일부 지역에서는 우산을 대형폐기물로 지정합니다. 지역별 별도 지정이 있으면 해당 지침이 우선해요.'
  };
 }
 if(isBasic(item))return {
  emoji:'🗑️',title:'일반 종량제봉투에 배출하세요',
  summary:`${itemName}은 위생을 고려해 일반 종량제봉투 배출을 기본으로 안내해 드려요. 별도의 오염 상태 입력은 필요하지 않습니다.`,
  steps:['내용물을 털고 이물질이 흩어지지 않도록 정리해 주세요.','일반 종량제봉투에 담아 봉투 입구를 묶어 배출해 주세요.'],
  alternative:'지역에 섬유류 별도 수거 사업이 있다면 해당 지침을 우선해 주세요.'
 };
 const accessories={
  scarf:{prep:'목도리는 세탁택에 따라 세탁하고 완전히 말린 후 접어 주세요.'},
  gloves:{prep:'장갑은 한 쌍을 모아 세탁택에 따라 세탁하고 완전히 건조해 주세요.',note:'이 안내는 의류용 장갑에 해당하며 고무장갑은 포함하지 않습니다.'},
  hat:{prep:'모자는 세탁 표시와 형태를 고려해 관리하고 완전히 말려 주세요.'}
 };
 const extra=accessories[t];
 const receiver=extra?'의류수거함(해당 소품을 수거하는 경우)':'의류수거함';
 if(condition==='clean')return {
  emoji:'♻️',title:`${receiver}에 배출하세요`,
  summary:extra?`${itemName}이 깨끗하고 다시 사용할 수 있다면 해당 소품을 받는 의류수거함을 이용해 주세요. 수거 대상이 아니라면 나눔을 우선 고려해 주세요.`:'옷이 깨끗하고 다시 입을 수 있다면 의류수거함을 이용해 주세요. 나눔이나 중고 판매도 좋은 선택이에요.',
  steps:extra?[extra.prep,'오염·냄새·곰팡이·심한 훼손이 없는지 확인해 주세요.','해당 소품을 수거하는 의류수거함 안에 넣어 주세요. 수거함 밖에 두지 마세요.']:
     ['주머니를 비우고 옷의 상태를 확인해 주세요.','완전히 건조한 뒤 깨끗하게 접어 주세요.','다시 입을 수 있는 옷만 의류수거함 안에 넣어 주세요.'],
  ...(extra?.note?{alternative:extra.note}:{})
 };
 if(condition==='washable')return {
  emoji:'🫧',title:`세탁·건조 후 ${receiver}에 배출하세요`,
  summary:`${itemName}의 오염을 제거하고 다시 사용할 수 있다면 세탁 후 수거함에 배출할 수 있어요. 젖거나 오염된 상태로 넣지 말아 주세요.`,
  steps:['세탁표시와 소재에 맞게 오염을 제거해 주세요.','완전히 말린 뒤 얼룩·냄새·곰팡이가 남지 않았는지 확인해 주세요.',extra?extra.prep:'다시 입을 수 있을 정도로 깨끗한 상태인지 확인해 주세요.',extra?'해당 소품을 수거하는 의류수거함에 넣어 주세요.':'의류수거함 안에 넣어 주세요.'],
  alternative:extra?'오염이 남거나 재사용할 수 없다면 일반 종량제봉투에 배출해 주세요. 해당 수거함이 잡화류를 받지 않으면 나눔 등 재사용 경로를 우선 고려해 주세요.':'세탁 후에도 오염이 남아 재사용할 수 없다면 일반 종량제봉투에 배출해 주세요.'
 };
 return {
  emoji:'🗑️',title:'일반 종량제봉투에 배출하세요',
  summary:condition==='dirty'?`${itemName}에 지워지지 않는 오염이나 곰팡이가 있다면 의류수거함에 넣지 말고 종량제봉투로 배출해 주세요.`:`${itemName}이 심하게 훼손되어 다시 사용하기 어렵다면 종량제봉투로 배출해 주세요.`,
  steps:['의류수거함에는 넣지 마세요.','다른 물건을 오염시키지 않도록 정리해 일반 종량제봉투에 넣어 주세요.','봉투를 묶어 일반쓰레기 배출 방식으로 내놓아 주세요.']
 };
}
// Play a short sound for actual clicks on controls, including buttons rendered later.
// Capturing ensures the sound also runs before a button redraws the current screen.
el.addEventListener('click',e=>{
 if(!(e.target instanceof Element))return;
 const control=e.target.closest('button,[data-act],a[href],summary,select,input[type="checkbox"],input[type="radio"]');
 if(!control||control.matches(':disabled,[aria-disabled="true"]')||control.dataset.act==='toggle-sound')return;
 const act=control.dataset.act||'';
 const kind=/^(navigate-back|back|care-back|dispose-back|back-saved)$/.test(act)?'back':
   /^(pick-|occasion|tab|symbol|condition|care-mode|care-stain|care-age|care-storage|care-device|care-styler-goal|care-compare-item|select-item)/.test(act)?'select':
   /^(add-cloth|save-outfit|care-save-label|closet-done)$/.test(act)?'confirm':'tap';
 clickHadError=false;
 queueMicrotask(()=>{if(!clickHadError)playClickSound(kind)});
},true);

// Single event delegation: no external scripts or databases.
el.addEventListener('click',e=>{const target=e.target instanceof Element?e.target:e.target.parentElement;const b=target?.closest('[data-act]');if(!b)return;const act=b.dataset.act;const val=b.dataset.val;
 if(act==='toggle-sound'){
  soundEnabled=!soundEnabled;
  try{localStorage.setItem(SOUND_STORAGE_KEY,soundEnabled?'on':'off')}catch(e){}
  if(soundEnabled)playClickSound('select');
  render();
  notify(soundEnabled?'클릭 효과음을 켰어요.':'클릭 효과음을 껐어요.','success');
  return;
 }
 if(act==='navigate-back'){navigateBack();return}if(act==='home'){move('landing');return}if(act==='start'){move('closet');return}if(act==='edit'){move('closet');return}if(act==='back'){navigateBack();return}if(act==='closet-add'){state.closetFormOpen=true;render();window.scrollTo({top:0,behavior:'smooth'});return}if(act==='closet-show'){state.closetFormOpen=false;render();return}if(act==='pick-favorite'){currentClothForm();state.draft.favorite=!state.draft.favorite;render();return}if(act==='toggle-favorite'){const it=state.items.find(x=>x.id===b.dataset.id);if(it&&!isBasic(it)){it.favorite=!Boolean(it.favorite);state.rec=null;state.recHistory=[];save();render();notify(it.favorite?'즐겨찾기에 추가했어요 ♥':'즐겨찾기에서 해제했어요.','success');}return}if(['pick-color','pick-thick','pick-fabric'].includes(act)){currentClothForm();if(act==='pick-color')state.draft.color=Number(val);if(act==='pick-thick')state.draft.thick=Number(val);if(act==='pick-fabric'){
  const prev=Array.isArray(state.draft.fabrics)?state.draft.fabrics:[];
  if(!FABRIC_CHOICES.includes(val))return;
  state.draft.fabrics=val==='unknown'?(prev.includes('unknown')?[]:['unknown']):prev.includes(val)?prev.filter(k=>k!==val):[...prev.filter(k=>k!=='unknown'),val];
 }render();return}if(act==='add-cloth'){addCloth();return}if(act==='remove-cloth'){deleteCloth(b.dataset.id);return}if(act==='closet-done'){if(!wardrobeCount()){notify('먼저 옷을 한 벌 이상 등록해 주세요.');return;}save();move('app');return}
 if(act==='tab'){const nextTab=b.dataset.key;if(nextTab==='recommend'&&state.tab!=='recommend')resetWeatherTemperatures();state.tab=nextTab;render();return}
 if(act==='view-saved'){move('saved');return}
 if(act==='back-saved'){state.tab='recommend';move('app');return}
 if(act==='save-outfit'){saveCurrentOutfit();return}
 if(act==='delete-saved'){
  const record=state.savedOutfits.find(x=>x.id===b.dataset.id);
  if(!record)return;
  if(!window.confirm('이 코디를 저장 목록에서 삭제할까요?'))return;
  state.savedOutfits=state.savedOutfits.filter(x=>x.id!==record.id);save();render();notify('저장한 코디를 삭제했어요.','success');return;
 }
 if(act==='occasion'){saveWeatherInputs();state.occasion=val;state.rec=null;state.recHistory=[];save();render();return}if(act==='recommend'||act==='recommend-again'){recommend();return}
 if(act==='select-item'){if(state.tab==='care'){state.careItem=b.dataset.id;const it=state.items.find(x=>x.id===state.careItem);state.careSyms={...(it?.careSymbols||{})};state.careEditingLabels=it?.type!=='umbrella'&&!validCareSymbols(it?.careSymbols);state.careMode=null;state.careStain=null;state.careAge=null;state.careStorage=null;state.careStylerDevice=null;state.careStylerGoal=null;state.careCompareIds=[];state.careResult=null;}else{state.disposeItem=b.dataset.id;state.condition=null;state.disposeResult=null;}render();return}
 if(act==='care-next1'){if(!state.careItem){notify('관리할 옷을 먼저 선택해 주세요.');return;}const it=state.items.find(x=>x.id===state.careItem);state.careSyms={...(it?.careSymbols||{})};state.careEditingLabels=it?.type!=='umbrella'&&!validCareSymbols(it?.careSymbols);state.careStep=2;render();return;}
 if(act==='symbol'){state.careSyms[b.dataset.group]=val;render();return;}
 if(act==='care-edit-label'){state.careEditingLabels=true;state.careSyms={...(state.items.find(i=>i.id===state.careItem)?.careSymbols||{})};render();return;}
 if(act==='care-label-unknown'){state.careSyms={...LABEL_UNKNOWN};const it=state.items.find(x=>x.id===state.careItem);if(it){it.careSymbols={...state.careSyms};save();}state.careEditingLabels=false;render();notify('모르는 표시로 저장했어요. 정확한 관리택을 알게 되면 수정해 주세요.','success');return;}
 if(act==='care-save-label'){if(!validCareSymbols(state.careSyms)){notify('세탁·표백·건조·다림질·전문세탁 표시를 모두 선택해 주세요. 모르면 ‘모름’을 선택하셔도 돼요.');return;}const it=state.items.find(x=>x.id===state.careItem);if(it){it.careSymbols={...state.careSyms};save();}state.careEditingLabels=false;render();notify('이 옷의 세탁표시를 저장했어요. 다음에도 자동으로 불러옵니다.','success');return;}
 if(act==='care-mode'){state.careMode=val;render();return;}
 if(act==='care-stain'){state.careStain=val;render();return;}
 if(act==='care-age'){state.careAge=val;render();return;}
 if(act==='care-storage'){state.careStorage=val;render();return;}
 if(act==='care-device'){state.careStylerModel=document.getElementById('care-device-model')?.value||state.careStylerModel;state.careStylerDevice=val;render();return;}
 if(act==='care-styler-goal'){state.careStylerModel=document.getElementById('care-device-model')?.value||state.careStylerModel;state.careStylerGoal=val;render();return;}
 if(act==='care-compare-item'){const id=b.dataset.id;state.careCompareIds=state.careCompareIds.includes(id)?state.careCompareIds.filter(x=>x!==id):[...state.careCompareIds,id];render();return;}
 if(act==='care-next2'){
   const it=state.items.find(x=>x.id===state.careItem);
   if(!it){notify('관리할 옷을 다시 선택해 주세요.');state.careStep=1;render();return;}
   if(it.type!=='umbrella'&&(state.careEditingLabels||!validCareSymbols(it.careSymbols))){notify('이 옷의 세탁표시를 먼저 저장해 주세요. 모르면 ‘모름’으로 저장할 수 있어요.');return;}
   if(!state.careMode){notify('세탁·얼룩 제거·보관 등 관리 목적을 선택해 주세요.');return;}
   if(state.careMode==='stain'&&!state.careStain){notify('얼룩 종류를 먼저 선택해 주세요.');return;}
   if(state.careMode==='stain'&&!state.careAge){notify('얼룩이 언제 생겼는지 선택해 주세요.');return;}
   if(state.careMode==='store'&&!state.careStorage){notify('보관할 기간을 선택해 주세요.');return;}
   if(state.careMode==='styler'&&!state.careStylerDevice){notify('사용하는 의류관리기를 선택해 주세요.');return;}
   if(state.careMode==='styler'&&!state.careStylerGoal){notify('의류관리기 사용 목적을 선택해 주세요.');return;}
   if(state.careMode==='compare'&&!state.careCompareIds.length){notify('함께 세탁할 다른 옷을 하나 이상 선택해 주세요.');return;}
   if(state.careMode==='styler')state.careStylerModel=document.getElementById('care-device-model')?.value.trim()||'';
   state.careResult=careInstructions(it,it.careSymbols,state.careMode,{stain:state.careStain,age:state.careAge,storage:state.careStorage,device:state.careStylerDevice,goal:state.careStylerGoal,model:state.careStylerModel,compareIds:state.careCompareIds});
   render();window.scrollTo({top:0,behavior:'smooth'});return;
 }
 if(act==='care-back'){state.careStep=1;render();return;}
 if(act==='care-edit-symbol'){state.careResult=null;state.careStep=2;render();return;}
 if(act==='care-reset'){state.careResult=null;state.careStep=1;state.careItem=null;state.careSyms={};state.careEditingLabels=true;state.careMode=null;state.careStain=null;state.careAge=null;state.careStorage=null;state.careStylerDevice=null;state.careStylerGoal=null;state.careCompareIds=[];render();return;}
 if(act==='dispose-next1'){if(!state.disposeItem){notify('폐기할 옷을 먼저 선택해 주세요.');return;}const it=state.items.find(x=>x.id===state.disposeItem);if(it&&isBasic(it)){state.condition='basic';state.disposeStep=3;state.disposeResult=disposalInstructions(it,'basic');render();window.scrollTo({top:0,behavior:'smooth'});return;}state.disposeStep=2;render();return}if(act==='condition'){state.condition=val;render();return}if(act==='dispose-next2'){if(!state.condition){notify('옷의 오염·손상 상태를 먼저 선택해 주세요.');return;}const it=state.items.find(x=>x.id===state.disposeItem);if(!it){notify('옷을 다시 선택해 주세요.');return;}state.disposeResult=disposalInstructions(it,state.condition);render();window.scrollTo({top:0,behavior:'smooth'});return}if(act==='dispose-back'){state.disposeStep=1;render();return}if(act==='dispose-reset'){state.disposeItem=null;state.disposeStep=1;state.condition=null;state.disposeResult=null;render();return}if(act==='dispose-remove'){deleteCloth(state.disposeItem);return}
});

el.addEventListener('change',e=>{
 if(e.target.id==='nv-sky'){
  state.manual.rain=e.target.value;state.weather=null;state.rec=null;state.recHistory=[];
 }
 if(e.target.id==='cl-type'){state.draft.type=e.target.value;render();}
});
el.addEventListener('input',e=>{
 if(e.target.id==='occasion-other-text'){state.occasionOther=e.target.value;save();}
 if(e.target.id==='care-device-model')state.careStylerModel=e.target.value;
 if(e.target.id==='nv-low'||e.target.id==='nv-high'){
  state.manual[e.target.id.slice(3)]=e.target.value;state.weather=null;state.rec=null;state.recHistory=[];
 }
});
render();
})();
