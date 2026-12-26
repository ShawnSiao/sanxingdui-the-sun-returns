// Read the query before the first paint. Changing languages in place keeps
// the active shot, free camera, open evidence card and audio clock intact.
const english={
  '古蜀城邑三维实景推演':'An imagined 3D reconstruction of ancient Shu',
  '返回首页':'Sanxingdui home',
  '古城从破晓到入夜':'City light from dawn to night',
  '青铜表面色泽推演':'Bronze surface, from fresh casting to patina',
  '大立人手势推演':'What might the standing figure have held?',
  '观察握孔':'Inspect hands','查看全身':'Full figure',
  '收起':'Close field notes','漫游地点':'Explore the city','影片进度':'Film timeline',
  '旁白字幕':'Narration and object captions','暂停':'Pause','播放':'Play','静音':'Mute','打开声音':'Unmute','全屏':'Full screen','关闭':'Close',
  '晨雾':'Dawn','城南':'Southern quarter','暮色':'Dusk','入夜':'Night',
  '舟上':'Aboard','桥下':'Under the bridge','河埠':'Landing',
  '正殿':'Main hall','庭院':'Courtyard','玉芯网格':'Jade in bronze','金杖':'Gold staff',
  '夯范':'Tamp the mould','合范':'Clay mould','铜液':'The pour','铸场':'Foundry floor','观铸':'Watch the casting','桥头':'Bridge approach','白鹭':'Egrets','惊飞':'Egrets take flight',
  '民居':'Homes','廊下':'Eaves','玉工':'Jade worker','执玉人':'Jade bearer','铜罍':'Bronze lei','工棚':'Workshop','磨玉':'Polishing','牙璋':'Jade blade',
  '人群':'Procession','铜鸟首':'Bird head','登台':'Steps',
  '祭场':'Forecourt','海贝':'Cowries','顶尊人像':'Kneeling figure',
  '殿前':'Entrance','金面铜首':'Gold masks','立人':'Standing figure','纵目':'Protruding eyes',
  '龙':'Dragon','树身':'Trunk','枝头':'Birds',
  '日轮':'Sun wheel','南望':'Looking south','传火':'Passing the flame','全城':'City lights',
  '行舟':'Set out','过桥':'Pass under the bridge','划桨':'Row','琢玉':'Work the jade',
  '入场':'Join the procession','行礼':'Bow','献贝':'Offer shells','点火':'Light the fires','点亮全城':'Light the city',
  '考古与想象':'Field notes',
  '自由飞行':'Free flight','返回原处':'Return','空中视角光线':'Light over the city',
  '飞行操作':'Flight controls',
  '初铸与锈色用来比较不同表面在光下的变化。两种颜色均为艺术推演。':
    'Move the slider to compare freshly cast bronze with aged patina. Both finishes are artistic interpretations.',
  '4K 逐帧渲染需较多显存。请使用电脑，预留约 1 GB 空间，并保持页面打开。':
    '4K rendering requires extra graphics memory. Use a computer, allow about 1 GB of free space and keep this page open.',
  '将整部影片与配乐保存到本机，导出时请保持页面打开。':
    'Save the full film and soundtrack to this device. Keep this page open during export.',
  '开始导出':'Start export','停止导出':'Cancel export','再次下载':'Download again','已停止导出。':'Export cancelled.',
  '正在渲染影片':'Rendering','请保持页面打开':'Keep this page open','已生成':'Ready',
  '当前浏览器无法编码影片，请用新版 Chrome 或 Edge 打开。':
    'This browser cannot encode the film. Try a recent version of Chrome or Edge.',
  '未能完整编码画面或声音。':'Could not finish encoding the video or audio.'
}
export let en=new URLSearchParams(location.search).get('lang')!=='zh'
export const tr=label=>en?(english[label]??label):label
export const entry=item=>en?item.en:item

// Only static text nodes are rebound. Buttons retain their child SVGs and
// range inputs, and the dynamic labels come from the current player state.
const labels=Array.from(document.querySelectorAll('[data-en]'),el=>[el,el.dataset.zh??el.textContent])
const aria=Array.from(document.querySelectorAll('[aria-label]'),el=>[el,el.getAttribute('aria-label')])
export function language(useEnglish){
  en=useEnglish
  document.documentElement.lang=en?'en':'zh-CN'
  for(const [el,zh] of labels)el.textContent=en?el.dataset.en:zh
  for(const [el,zh] of aria)el.setAttribute('aria-label',tr(zh))
  const swap=document.getElementById('language')
  swap.textContent=en?'中文':'EN'
  swap.lang=en?'zh-CN':'en'
  swap.setAttribute('aria-label',en?'切换至中文':'Switch to English')
}
