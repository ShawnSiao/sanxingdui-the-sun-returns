# Sanxingdui · The Sun Returns

[English](#english) · [中文](#中文)

Copy either version into a coding agent to build the film and interactive city from scratch.

## English

```text
Build Sanxingdui · The Sun Returns, an interactive 3D historical film set in the
ancient kingdom of Shu, in what is now Sichuan, China, roughly 3,000 years ago. Work
from a clean project. Deliver a working browser experience, the rendered film, and
the source needed to build both.

Aim for the weight and texture of live-action historical cinema. Use true 3D
geometry that holds up when the viewer moves behind a subject. Keep the light
direction, contact shadows and reflections consistent during camera moves.
Use a restrained palette of river mist, damp earth, warm metal and firelight.
Give the visitor physical scale through doorways, steps and passing bodies.

THE DRAMATIC QUESTION

What could a bronze mask see before it stood behind glass?

Let a first-time visitor from overseas spend one imagined day in the city. Reveal
the geography through the people at work and the sounds that carry across the city.
Nine white birds lift from a riverbank at dawn. Near sunset, the visitor recognizes
their silhouettes among the branches of a bronze tree. As the sun disappears, fires
spread through the streets below. The last aerial view must let us recognize the
route we took in the morning.

GROUND THE RECONSTRUCTION

Consult excavation plans from the Sichuan Provincial Institute of Cultural Relics
and Archaeology, the Qingguanshan foundation report, museum catalogues and
conservation records for Bronze Tree No. 1. Check object dimensions, profiles, joins
and surface details against documented views. Use these starting points for the
foundations, objects and tree.
https://www.sckg.com/uploads/soft/20230509/2-230509155622R7.pdf
https://www.chnmuseum.cn/portals/0/web/zt/20180719gshz/
https://www.sckg.com/uploads/soft/20230728/2-230HQ51110130.pdf

Keep a source log with links and material licenses. Use original geometry and assets
cleared for redistribution.

For every site and featured object, record the observed evidence, competing
interpretations and the choice made for the film. Identify compressed distances,
objects brought together from different periods, reconstructed roofs, workshop
locations, the ceremony, the birds' return and the solar alignment as artistic
decisions. Give the audience access to these distinctions through bilingual field
notes. Never present a guessed ritual function as an established fact.

BUILD ONE CONTINUOUS WORLD

Use Three.js and WebGL 2 with one world unit per metre. Model the floodplain,
mountains, waterways, earthen walls, neighbourhoods, workshops and sanctuary in one
coordinate system. Block out the entire route first. Check the sightlines from the
river, the processional avenue and the roof before adding detail.

Use a deterministic scene clock in seconds. Drive camera poses, sunlight, movement,
sound cues and captions from it. Store shot boundaries and exploration targets
together. Seeking to a time must reproduce the same scene as playing through it.

DIRECT THE FILM

Render 128 seconds at 24 fps, 16:9. Use the time ranges as editing boundaries. Move
between the scale of a city and the scale of a hand. Reserve wide lenses for
geography. Use a longer lens and restrained depth of field for faces and objects.

00:00–00:10  The city
Descend through morning haze over the plain. Follow the river past the rammed-earth
enclosure. Make the water gate, avenue and distant hall legible in a single view.
At 00:02.625, cut to the great mask at an oblique angle. Catch a broken glint on
one projecting eye as the narrator remembers a face behind glass. At 00:06, return
to the flight farther along the river. Keep the reveal clear of title cards.

00:10–00:18  The Mamu River
Drop to boat height. Show the landing, worn steps and a continuous path over the
bridge. Establish nine egrets on the bank before the approaching boat disturbs them.
Stagger their takeoffs and let their reflections break across the wake.

00:18–00:32  Qingguanshan
Follow someone from the courtyard into the shade of the hall. Let columns and
passing bodies reveal the scale of the structure. Catch light on a gold staff and on
the oval jade held inside a bronze lattice.

00:32–00:43  Two workshops
Follow a jade worker's thumb as it steadies the stone. Cut to the worker's eyes at
00:35. At 00:37 carry the rhythm of abrasion into a foundry. Show clay mould
sections, charcoal, the glowing pour and a finished casting. Make the sequence of
work visually understandable.

00:43–00:56  The avenue
Use the first drumbeat to change the whole street. Six drummers flank the route.
At 00:44.625, cut to shoulder height beside the procession. A spectator turns,
then shifts weight and steps back. Let neighbours respond a beat apart. Carry the
gust from one standard to the next. At 00:46.875, rejoin the moving procession. A bronze bird head and eye plaque mark the approach to the altar in
this story.

00:56–01:19  The offering
Let individual cowries strike the inside of a bronze zun. Show a lidded lei nearby.
Hold on the jade bearer's face at 01:03.5. Follow the gaze to a kneeling bronze
figure supporting a vessel, then enter the hall past gilded bronze heads. Keep the
poured offering and the vessel supported by the figure visually distinct.

01:19–01:26  The hands
Establish the scale of the standing bronze figure beside the people in the hall.
At 01:21.750, move close enough to see the clearance around a curved ivory tusk.
Lock the lens and camera for four frames on either side of 01:23.500. On that
frame, cut to the same hands without the tusk. Keep every knuckle in place.
Move sideways to reveal the different angles of the openings. Leave both readings
open to the viewer.

01:26–01:42  The tree and the mask
Follow the dragon up the bronze tree. Echo the river composition as the nine birds
come into view. Repeat three wingbeats from the river over the motionless bronze. Rise past the protruding eyes of the
great mask and clear the roof.

01:42–02:08  The return of light
Frame the late sun through a bronze wheel. Pass the flame from one group to the next
along paths the audience already knows. Pull back until the opening geography is
visible again. Hold the final view after the narrator falls silent.

MAKE THE MATERIALS AND PEOPLE BELIEVABLE

Build bronze with wall thickness, casting seams, worn edges, fine pits and
reflections that break across raised relief. Separate the warm alloy beneath from
oxidation in recesses. Give gold leaf small creases and broken edges. Give jade
cloudy inclusions and subtle transmission at thin edges. Judge the materials under
both daylight and firelight.

Model load-bearing timber joints, uneven thatch bundles, damp stains, trampled soil
and repairs to the walls. Vary vegetation with water and exposure. Let currents
respond to piers and banks. Drive cloth, smoke and foliage with a common wind field.

Use individually articulated fingers with thumb opposition, knuckles and contact
shadows. Animate weight transfer before every lift. Anchor feet to the local
surface, including stairs, docks and raised floors. For portraits, give eyelids,
tear lines, hairlines and skin distinct responses to light. Vary crowd silhouettes,
clothing, gaze and timing. Keep the avenue passable. Use instancing and
distance-based detail for the far crowd.

SOUND AND CAPTIONS

Record one continuous, intimate English performance by a fictional visitor. Use
these lines as the voice track, with approximate entry times. Match breaths and room
tone across cuts. Leave space for the water, abrasion, bellows, drums and shells.

00:01  I used to think of Sanxingdui as a face behind glass.
00:06  Then I tried to imagine the city that looked back at it.
00:13  Along the river, I counted nine white birds.
00:19  Three thousand years ago, here in what is now Sichuan, China.
00:33  I followed the sound of stone on stone, and felt the heat of the bronze.
00:43  Then I heard the drums, and everyone stepped aside.
00:56  I could hear the shells falling, one by one, into the bowl.
01:20  I kept wondering what those huge hands had once held.
01:27  And there, high up in the branches, I saw them again.
01:32  The nine birds from the river, cast in bronze.
01:39  I watched the sun slip behind the hills.
01:52  And one fire at a time, the city gave the light back.

Mix two stereo tracks, one with narration and one with just the score and scene
sounds for interactive replays. Keep dialogue intelligible. Provide English and
Chinese subtitles, with English on by default. Maintain a separate caption track for
each featured bronze, giving its name and a short role or question. Keep both tracks
clear of hands, faces and moving objects.

LET THE VIEWER INVESTIGATE

Offer Watch film, Explore and Export. During playback, Explore must preserve the
current moment and allow orbit and zoom. Provide free flight, touch controls and 40
views across ten destinations. Allocate them in this order.

City walls 5, Mamu River 4, Qingguanshan 5, jade workshop 4, bronze foundry 3,
avenue 3, altar 5, sanctuary 4, sacred tree 3, rooftop 4.

At 01:20, let the viewer remove and restore the tusk without moving the camera.
Provide “Inspect hands” and “Full figure” views. Keep the selected surface, hand
state and time when switching between them. When leaving the film for the close
view, match the tusk state to the frame. At the mask, let the viewer scrub between
new bronze and patina. At the tree, let them count
the birds. From the rooftop, let them trigger the lighting of the city. Give these
views direct links using ?view=hands, ?view=mask, ?view=birds and ?view=fire.
Support ?lang=zh. Changing language must preserve the viewpoint and playback time.

DELIVER AND VERIFY

Use a shared renderer for the live camera and a fixed-step export. Export 3840 ×
2160, 1920 × 1080 and 1280 × 720 where supported. Offer independent switches for
narrative subtitles and object labels. Use WebCodecs in compatible browsers and
provide an offline FFmpeg path for the master. Package the full 4K film with English
captions, a 90-second demonstration captured from the working interface, an
eight-second preview, timed subtitle files, a self-contained offline HTML, a hosted
build and reproducible build instructions. For the preview, edit 192 frames to
one drum phrase. Cut from city to eye, crowd, hands, wheel and city lights.
Remove the tusk on frame 100, counting from zero. Omit speech and captions. Show a preview and download progress while the hosted assets load.

Build and run the project from a clean checkout. Scrub all cuts, test each
interaction and inspect contact frames at full resolution. Check for floating or
buried people, broken grips, inaccessible bridges, sudden bird appearances, crowd
collisions, blocked captions and audio drift. Test desktop and narrow layouts.
Verify that the 90-second demonstration uses its own caption timings. Decode the
master to verify 3,072 frames, 128 seconds and audible stereo sound. Fix defects and
repeat the affected tests. Report any unverified or missing output accurately.
```

## 中文

```text
从空白工程开始制作互动式三维历史电影《三星堆·太阳归城》。
英文片名为 Sanxingdui · The Sun Returns。
故事发生在约三千年前的古蜀，地点在今天的中国四川。交付可实际操作的网页、
渲染完成的影片，以及能够复建两者的源码。

追求实拍历史电影的厚重感。主要物体都要建立能从背面观察的三维结构。
镜头运动时，光源方向、接触阴影和倒影要彼此吻合。
让河雾、湿土、温润的金属与火光构成主色调。
用门洞、阶梯和与观众擦肩而过的人建立空间尺度。

一、故事

一张青铜面具进入博物馆展柜之前，它曾经看见过怎样的世界？

让一位初次来到这里的海外访客用第一人称讲述古城中的一天。
观众跟随人物的行动和远处传来的声音，逐渐摸清这座城的方位。

清晨，九只白鸟从河岸飞起。傍晚，访客仰望青铜神树，认出了枝头那九道熟悉的轮廓。
太阳沉入山后，街巷间的火光依次亮起。最后回到开场的航拍高度，
让观众一眼认出自己今天走过的路。

二、考古依据和推演边界

查阅四川省文物考古研究院公布的遗址平面图、青关山建筑基址发掘报告、
博物馆藏品图录与一号青铜神树修复资料。依据多个角度的资料核对器物尺寸、侧面轮廓、
连接结构与表面细节。以下资料分别用于核对建筑基址、器物形制与神树结构。
https://www.sckg.com/uploads/soft/20230509/2-230509155622R7.pdf
https://www.chnmuseum.cn/portals/0/web/zt/20180719gshz/
https://www.sckg.com/uploads/soft/20230728/2-230HQ51110130.pdf

记录出处、链接和素材授权。自行建模，选用允许随工程分发的素材。

为每个地点和主要器物分别记录可观察的考古证据、存在争议的解释和影片采用的方案。
在中英文考古笔记中明确标出距离压缩、跨时期器物同场、屋顶复建、作坊位置、仪式流程、
白鸟呼应和日轮对准落日等艺术推演。器物用途尚有争议时，用假设或疑问表达。

三、空间与时间

采用 Three.js 和 WebGL 2，以米为单位，在同一坐标系内搭建河谷平原、
远山、水系、夯土城垣、聚落、作坊和神殿。先用简化体块走完全程，从河面、
长街和屋顶检查地标位置与视线，再细化建筑和人物。

以秒为单位建立统一的场景时钟，同步驱动摄影机、日照、人物、音效和字幕。
每个镜头记录切入时间、对应地点与可环绕观察的目标。将进度条拖到某个时刻，
应能复现正常播放到这里的场景状态。

四、分镜与剪辑

全长 128 秒，每秒 24 帧，画幅 16∶9。用广角交代空间关系，
用中长焦和克制的景深表现面部与器物。按照以下时间段组织剪辑，
让镜头在整座城市和一双手之间转换尺度。

00:00–00:10　古城初现
从笼罩平原的晨雾中下降，循着河道掠过夯土城垣。让水门、
长街和远处的大殿同时出现在画面里。00:02.625 切到纵目面具斜侧方，
让一道不连续的反光掠过柱状的眼睛，呼应旁白里隔着玻璃看见的那张脸。
00:06 切回沿河向前的航拍，摄影机已经越过先前的位置。片头留出完整地貌。

00:10–00:18　马牧河
镜头降至船舷高度。交代河埠、磨损的阶梯和连通两岸的桥面。
先让观众看见岸边栖息的九只白鹭。船靠近时，白鹭先后起飞，船尾的水波打碎倒影。

00:18–00:32　青关山
跟随一个人从庭院走入大殿檐下的阴影。利用近处立柱和穿行的人交代建筑尺度。
让光线依次扫过金杖和龟背形网格状青铜器中包裹的椭圆形玉石。

00:32–00:43　治玉坊与铸铜坊
先跟拍玉工固定玉料的拇指，00:35 切到他低垂的双眼。
00:37 让磨石的节奏延续到铸铜坊。依次交代陶范、炭火、铜液入范和完成的铸件，
让观众看懂工作顺序。

00:43–00:56　长街
第一声鼓响改变整条街的节奏。六名鼓手分列两侧。00:44.625 切到路旁观众的肩高，
让近处的人先转头，再移重心，退后一步。邻近几人错开节拍让出道路。
同一阵风沿街依次吹动旗幡。00:46.875 回到行进的队伍，穿过铜鸟首和眼形器标出的祭场入口。

00:56–01:19　献祭
让海贝逐枚落入青铜尊，听得见贝壳碰撞铜壁。交代旁边带盖的青铜罍。
01:03.5 停在执玉人面部，沿他的视线抬头看见顶尊跪坐人像，
再经过戴金面罩的青铜人头像进入神殿。
通过构图清楚区分桌面承接海贝的尊与跪坐人像托举的器物。

01:19–01:26　大立人的双手
让青铜大立人与殿中人物同框，交代尺度。01:21.750 切近景，看清弯曲象牙和手指间的空隙。
在 01:23.500 前后各锁定四帧机位和焦距，切到同一双空手，保持每个指节的位置。
随后向侧面移动，展示两个握孔的不同朝向。两种解释都留给观众判断。

01:26–01:42　神树与面具
沿着铜龙向树冠攀升。九只铜鸟进入视野时，呼应清晨河岸的构图，保留真实的青铜质地，
再次响起清晨河边的三声振翅，铜鸟静止不动。随后从青铜纵目面具前仰升，越过屋脊。

01:42–02:08　太阳归城
透过青铜太阳形器的中心看见落日。火种在人群之间传递，沿白天走过的路径逐处点亮。
镜头持续拉远，直到重新看见开场的地貌。旁白结束后，让最后的全景再停留片刻。

五、材质与人物

给青铜器建立真实壁厚、铸缝、磨损边缘和微小凹坑。让凸起纹饰打断反光，
区分暖色铜胎与凹处氧化层。金箔要有细小褶皱和破损边缘。玉石内部有云絮状杂质，薄边微透。
在日照和火光两种条件下检查材质。

让木构件的连接关系能够解释屋顶如何承重。表现参差的茅草束、潮湿水痕、
踩实的泥地和城垣修补层。根据水分与日照安排植物。河水在桥墩和岸边改变流向。旗帜、
烟气与树叶受同一风场影响。

每根手指独立设置关节，检查拇指对掌、指节弯曲和接触阴影。人物抬举重物前先转移重心。
脚底贴合局部地形、台阶、河埠或架高地板。面部特写分别处理眼睑、泪线、
发际线和皮肤的光照反应。人群在体态、服饰、视线和动作时机上有差异，为队伍留出通路。
远处人群采用实例化和分级细节。

六、声音与字幕

将以下英文旁白作为一段连续表演录制。让虚构访客像在向一位朋友讲述亲历的事情。
时间码为建议入点。跨镜头保持音色、呼吸与空间感一致。给水声、磨石声、风箱声、
鼓声和海贝碰撞声留出听觉空间。

00:01  I used to think of Sanxingdui as a face behind glass.
00:06  Then I tried to imagine the city that looked back at it.
00:13  Along the river, I counted nine white birds.
00:19  Three thousand years ago, here in what is now Sichuan, China.
00:33  I followed the sound of stone on stone, and felt the heat of the bronze.
00:43  Then I heard the drums, and everyone stepped aside.
00:56  I could hear the shells falling, one by one, into the bowl.
01:20  I kept wondering what those huge hands had once held.
01:27  And there, high up in the branches, I saw them again.
01:32  The nine birds from the river, cast in bronze.
01:39  I watched the sun slip behind the hills.
01:52  And one fire at a time, the city gave the light back.

输出两条立体声混音，一条含旁白，一条仅保留配乐与场景音供交互回放。确保人声清晰。
提供中英文字幕，默认英文。为主要青铜器单独建立注释轨，
显示器名和一句简短的用途描述或疑问。两种字幕均应避开手部、面部及运动中的关键物体。

七、交互设计

提供播放影片、漫游古城和导出影片三个入口。播放中切换到漫游时，保留当前时刻和机位，
允许环绕、缩放。支持自由飞行和触摸操作。在十个地点设置四十个观察视点，分配如下。

城垣 5 个，马牧河 4 个，青关山 5 个，治玉坊 4 个，铸铜坊 3 个，
长街 3 个，祭台 5 个，神殿 4 个，神树 3 个，屋顶 4 个。

在 01:20 切入漫游，可以固定机位拿掉或放回象牙。在「观察握孔」和「查看全身」之间切换时，
保留铜色、手中物和时间。从正片近景进入漫游时，保持切入时刻的手势。观察纵目面具时，
可以拖动滑杆比较新铸铜色与锈色。进入树冠后，可以数清九只鸟。登上屋顶，
可以触发全城燃灯。四处分别支持 ?view=hands、?view=mask、
?view=birds 和 ?view=fire 直达。
以 ?lang=zh 打开中文界面。切换语言时保留机位和播放进度。

八、交付与验收

实时浏览和逐帧导出共用渲染器。导出采用固定时间步长，
按设备能力提供 3840 × 2160、
1920 × 1080 和 1280 × 720 三种分辨率。
允许分别开关旁白字幕和器物注释。兼容浏览器使用 WebCodecs 编码，
同时提供离线 FFmpeg 母版制作流程。

交付带英文字幕的 4K 正片、从可操作网页实录的 90 秒演示片、8 秒预告、带时间码的字幕文件、
可独立运行的离线 HTML、可部署的网站、源码及复建说明。在线版先呈现预览画面，
显示真实资源加载进度。预告共 192 帧，不加旁白和字幕。跟随一段连续鼓点剪辑，
依次呈现古城、纵目、长街、双手、日轮和火光。从零开始计帧，在第 100 帧移去象牙。

从干净的源码目录复建并运行项目，逐个检查剪辑点和交互操作。按原始分辨率查看手指与器物、
脚底与地面的接触帧。排查人物悬空或陷地、握持穿模、桥面无法抵达、鸟群突然出现、
人群碰撞、字幕遮挡和声画漂移。检查桌面和窄屏布局，
单独核对 90 秒演示片的字幕时间轴。解码母版，核对 3072 帧、
128 秒时长和可听的立体声轨。发现问题后修复并复测。
交付时逐项说明尚未完成或未经验证的内容。
```
