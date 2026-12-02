let scene; // 保存 Three.js 場景
let camera; // 保存透視攝影機
let renderer; // 保存 Three.js 渲染器
let animatedCharacters = []; // 保存需要逐影格移動的行人與腳踏車
let walkableSurfaces = []; // 保存平台與橋面的 Three.js Raycaster 可點擊表面
let solidObstacles = []; // 保存樹木、長椅與路燈的角色碰撞圓
let viewSize = 1; // 保存滾輪控制的攝影機縮放比例
let sceneClock; // 保存場景動畫計時器
const cameraTarget = new THREE.Vector3(0, 1.2, 0); // 設定攝影機旋轉時固定注視的平台中央
const cameraFollowTarget = new THREE.Vector3(0, 1.2, 0); // 保存平滑跟隨玩家時攝影機的目標中心
const minCameraElevation = THREE.MathUtils.degToRad(15); // 設定攝影機最低俯視角度為十五度
const maxCameraElevation = THREE.MathUtils.degToRad(50); // 設定攝影機最高俯視角度為五十度
let cameraDistance = 0; // 保存攝影機與注視點之間的距離
let cameraAzimuth = 0; // 保存攝影機繞場景水平旋轉的角度
let cameraElevation = 0; // 保存攝影機相對水平面的俯視角度
let cameraDragging = false; // 記錄目前是否正在左鍵拖曳旋轉攝影機
let activePointerId = null; // 保存目前拖曳攝影機的滑鼠指標識別碼
let lastPointerX = 0; // 保存上一個滑鼠位置的水平座標
let lastPointerY = 0; // 保存上一個滑鼠位置的垂直座標
let characterActors = []; // 保存角色模型以供外觀控制與肢體動畫使用
let remotePlayers = new Map(); // 以伺服器玩家識別碼保存遠端角色與目標位置
let remoteAppearanceData = new Map(); // 暫存尚未建立角色的遠端外觀自訂訊息
const characterSettings = { shirtColor: "#3d7899", hairColor: "#48382f", hat: true, backpack: false, pet: false }; // 保存角色外觀控制的初始設定
let multiplayerCorrectCount = 0; // 保存答對的數學題數並同步老師伺服器六題進度
let firstTryCorrectCount = 0; // 保存第一次作答即答對的題數供伺服器排行統計
let stampPoints = []; // 保存地圖上的五個集章地點及其完成狀態
let stampLabelHits = []; // 保存 p5.js 繪製的集章膠囊標籤點擊範圍
let quizAnswerHits = []; // 保存 p5.js 繪製的四個數學答案按鈕點擊範圍
let selectedStampIndex = null; // 保存目前選取並顯示說明的集章地點編號
let activeQuiz = null; // 保存目前顯示中的地點考題與題庫索引
const quizQuestionBanks = [ // 為五個集章地點分別準備可輪替的數學選擇題
  [ // 第一地點的數學題庫
    { question: "24 + 18 = ?", options: ["40", "42", "44", "46"], answer: 1 }, // 建立第一題加法題
    { question: "63 - 27 = ?", options: ["34", "35", "36", "37"], answer: 2 }, // 建立第二題減法題
    { question: "7 × 8 = ?", options: ["54", "56", "58", "64"], answer: 1 }, // 建立第三題乘法題
    { question: "81 ÷ 9 = ?", options: ["7", "8", "9", "10"], answer: 2 } // 建立第四題除法題
  ], // 結束第一地點題庫
  [ // 第二地點的數學題庫
    { question: "35 + 29 = ?", options: ["62", "63", "64", "65"], answer: 2 }, // 建立第一題加法題
    { question: "90 - 46 = ?", options: ["42", "43", "44", "45"], answer: 2 }, // 建立第二題減法題
    { question: "6 × 9 = ?", options: ["45", "54", "56", "63"], answer: 1 }, // 建立第三題乘法題
    { question: "72 ÷ 8 = ?", options: ["8", "9", "10", "11"], answer: 1 } // 建立第四題除法題
  ], // 結束第二地點題庫
  [ // 第三地點的數學題庫
    { question: "48 + 37 = ?", options: ["83", "84", "85", "86"], answer: 2 }, // 建立第一題加法題
    { question: "100 - 58 = ?", options: ["40", "41", "42", "43"], answer: 2 }, // 建立第二題減法題
    { question: "12 × 7 = ?", options: ["72", "78", "84", "96"], answer: 2 }, // 建立第三題乘法題
    { question: "96 ÷ 12 = ?", options: ["6", "7", "8", "9"], answer: 2 } // 建立第四題除法題
  ], // 結束第三地點題庫
  [ // 第四地點的數學題庫
    { question: "56 + 28 = ?", options: ["82", "83", "84", "85"], answer: 2 }, // 建立第一題加法題
    { question: "120 - 75 = ?", options: ["43", "44", "45", "46"], answer: 2 }, // 建立第二題減法題
    { question: "9 × 11 = ?", options: ["88", "99", "101", "109"], answer: 1 }, // 建立第三題乘法題
    { question: "108 ÷ 12 = ?", options: ["7", "8", "9", "10"], answer: 2 } // 建立第四題除法題
  ], // 結束第四地點題庫
  [ // 第五地點的數學題庫
    { question: "67 + 26 = ?", options: ["91", "92", "93", "94"], answer: 2 }, // 建立第一題加法題
    { question: "150 - 84 = ?", options: ["64", "65", "66", "67"], answer: 2 }, // 建立第二題減法題
    { question: "13 × 6 = ?", options: ["68", "72", "78", "84"], answer: 2 }, // 建立第三題乘法題
    { question: "144 ÷ 16 = ?", options: ["7", "8", "9", "10"], answer: 2 } // 建立第四題除法題
  ] // 結束第五地點題庫
]; // 結束五個地點的數學題庫
let playerCharacter = null; // 保存可由玩家自訂及控制移動的角色
let playerDestination = null; // 保存玩家目前正前往的地圖座標
let playerNickname = "小島探險家"; // 保存玩家輸入的角色暱稱
let cameraPointerMoved = false; // 記錄左鍵是否移動過以避免拖曳後誤觸發移動
const platformCenters = [-7.2, 0, 7.2]; // 定義三座平台沿水平方向的位置
const platformSize = 5.4; // 定義每座方形平台的邊長
const playerCollisionRadius = 0.2; // 設定玩家角色在平台邊緣及障礙物周圍的安全半徑
function initScene(viewportWidth, viewportHeight) { // 建立場景、攝影機、光線與所有場景物件
  scene = new THREE.Scene(); // 建立 Three.js 3D 場景
  scene.background = new THREE.Color(0xb7dbe3); // 設定較柔和的淡藍色天空背景
  scene.fog = new THREE.Fog(0xb7dbe3, 38, 90); // 以柔和霧氣融合遠方背景
  camera = new THREE.PerspectiveCamera(42, viewportWidth / viewportHeight, 0.1, 150); // 建立透視攝影機與初始視野
  camera.position.set(17, 19, 24); // 將攝影機放在場景右上方斜俯視
  initializeCameraOrbit(); // 根據初始攝影機位置設定可旋轉的環繞參數
  renderer = new THREE.WebGLRenderer({ antialias: true, alpha: false }); // 建立平滑抗鋸齒的 WebGL 渲染器
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2)); // 限制像素比以兼顧畫質與效能
  renderer.setSize(viewportWidth, viewportHeight); // 讓渲染器填滿瀏覽器視窗
  renderer.shadowMap.enabled = true; // 啟用即時陰影
  renderer.shadowMap.type = THREE.PCFSoftShadowMap; // 使用柔和的過濾陰影
  renderer.outputEncoding = THREE.sRGBEncoding; // 以正確的 sRGB 色彩空間輸出
  renderer.toneMapping = THREE.ACESFilmicToneMapping; // 以電影色調映射壓低刺眼高光並保留顏色層次
  renderer.toneMappingExposure = 0.78; // 降低整體曝光以減輕畫面亮度
  renderer.domElement.id = "three-scene"; // 設定場景畫布的識別名稱
  renderer.domElement.style.position = "fixed"; // 將場景畫布固定在視窗
  renderer.domElement.style.inset = "0"; // 讓場景畫布貼齊視窗四側
  renderer.domElement.style.width = "100%"; // 讓場景畫布覆蓋完整視窗寬度
  renderer.domElement.style.height = "100%"; // 讓場景畫布覆蓋完整視窗高度
  renderer.domElement.style.zIndex = "0"; // 將場景畫布放在頁面底層
  renderer.domElement.style.display = "block"; // 移除畫布的行內元素空白
  renderer.domElement.style.cursor = "grab"; // 以抓取游標提示可按住左鍵旋轉視角
  renderer.domElement.style.touchAction = "none"; // 避免觸控拖曳時瀏覽器接管手勢
  renderer.domElement.addEventListener("pointerdown", handleCameraPointerDown); // 在畫布按下左鍵時開始攝影機拖曳
  renderer.domElement.addEventListener("pointermove", handleCameraPointerMove); // 在畫布移動指標時更新攝影機角度
  renderer.domElement.addEventListener("wheel", handleSceneWheel, { passive: false }); // 在 3D 畫布上使用滾輪縮放攝影機
  window.addEventListener("pointerup", handleCameraPointerEnd); // 在放開滑鼠時結束攝影機拖曳
  window.addEventListener("pointercancel", handleCameraPointerEnd); // 在指標操作取消時結束攝影機拖曳
  document.body.appendChild(renderer.domElement); // 將 Three.js 畫布加入頁面
  const ambientLight = new THREE.HemisphereLight(0xeafcff, 0x52705a, 0.62); // 降低天空環境光以保留物件明暗層次
  scene.add(ambientLight); // 將環境光加入場景
  const sunLight = new THREE.DirectionalLight(0xfff1cf, 0.95); // 降低暖色方向光以避免高光過曝
  sunLight.position.set(-10, 22, 12); // 設定陽光從左上方照射
  sunLight.castShadow = true; // 讓方向光產生物件陰影
  sunLight.shadow.mapSize.set(2048, 2048); // 提高陰影貼圖解析度
  sunLight.shadow.camera.left = -24; // 設定陰影攝影機左側範圍
  sunLight.shadow.camera.right = 24; // 設定陰影攝影機右側範圍
  sunLight.shadow.camera.top = 24; // 設定陰影攝影機上側範圍
  sunLight.shadow.camera.bottom = -24; // 設定陰影攝影機下側範圍
  sunLight.shadow.bias = -0.00025; // 減少陰影表面的瑕疵
  sunLight.shadow.radius = 5; // 擴大陰影濾鏡以呈現柔和效果
  scene.add(sunLight); // 將陽光加入場景
  createWater(); // 建立環繞平台的淡藍色水面
  platformCenters.forEach((centerX, index) => createPlatform(centerX, index)); // 建立三座有斜紋側面的方形平台
  for (let index = 0; index < platformCenters.length - 1; index += 1) createBridge(platformCenters[index], platformCenters[index + 1]); // 以黃色欄杆橋連接相鄰平台
  createLandscaping(); // 在平台上建立樹木、長椅與路燈
  createCharacters(); // 建立可在平台間往返移動的行人與單車騎士
  createStampPoints(); // 建立五個橘色集章圓圈與完成狀態
  setupCharacterControls(); // 綁定角色外觀選項並套用初始設定
  setupPlayerControls(); // 綁定玩家暱稱與角色外觀控制
  renderer.domElement.addEventListener("click", handleSceneClick); // 處理集章標籤點擊及地圖移動指令
  sceneClock = new THREE.Clock(); // 啟動角色移動所使用的計時器
} // 結束場景初始化函式
function createWater() { // 建立一大片淡藍色水面
  const water = new THREE.Mesh(new THREE.PlaneGeometry(200, 200), new THREE.MeshStandardMaterial({ color: 0x72bdce, roughness: 0.42, metalness: 0.02 })); // 建立較沉穩且低反光的淡藍水面
  water.rotation.x = -Math.PI / 2; // 將平面轉為水平水面
  water.position.y = -0.12; // 將水面置於平台下方
  water.receiveShadow = true; // 讓水面承接物件投影
  scene.add(water); // 將水面加入場景
  const waterBase = new THREE.Mesh(new THREE.BoxGeometry(200, 1.1, 200), new THREE.MeshStandardMaterial({ color: 0x579eae, roughness: 0.65 })); // 建立水面下方的厚實底座
  waterBase.position.y = -0.72; // 將底座放在水面之下
  waterBase.receiveShadow = true; // 讓底座也能承接陰影
  scene.add(waterBase); // 將底座加入場景
} // 結束水面建立函式
function createPlatform(centerX, index) { // 建立平台本體、頂面與黃黑斜紋
  const platform = new THREE.Group(); // 建立平台群組方便統一定位
  platform.position.set(centerX, 0, index === 1 ? 0 : (index === 0 ? -0.25 : 0.25)); // 讓三座平台沿微微錯落的方向排列
  const base = new THREE.Mesh(new THREE.BoxGeometry(platformSize, 0.82, platformSize), new THREE.MeshStandardMaterial({ color: 0x252a29, roughness: 0.88 })); // 建立深色方形平台側面基座
  base.position.y = 0.31; // 將平台基座底部放在水面上
  base.castShadow = true; // 讓平台基座投下陰影
  base.receiveShadow = true; // 讓平台基座接收陰影
  platform.add(base); // 將深色基座加入平台
  const top = new THREE.Mesh(new THREE.BoxGeometry(platformSize - 0.12, 0.18, platformSize - 0.12), new THREE.MeshStandardMaterial({ color: index === 1 ? 0x6da963 : 0x659d5d, roughness: 0.95 })); // 建立較柔和的綠色平台地面
  top.position.y = 0.78; // 將綠色地面放在基座上方
  top.castShadow = true; // 讓地面邊緣投下柔和陰影
  top.receiveShadow = true; // 讓頂面接收樹木與設施的陰影
  platform.add(top); // 將綠色地面加入平台
  walkableSurfaces.push(top); // 登記平台頂面供 Raycaster 點擊移動
  const trim = new THREE.Mesh(new THREE.BoxGeometry(platformSize + 0.08, 0.12, platformSize + 0.08), new THREE.MeshStandardMaterial({ color: 0xf3cb43, roughness: 0.75 })); // 建立平台上緣的細黃色收邊
  trim.position.y = 0.73; // 將黃色收邊置於基座與頂面交界
  platform.add(trim); // 將黃色收邊加入平台
  for (let stripeIndex = -2; stripeIndex <= 2; stripeIndex += 1) { // 沿平台四側配置黃黑警示斜紋
    const stripeMaterial = new THREE.MeshStandardMaterial({ color: 0xffd12e, roughness: 0.78 }); // 建立黃色斜紋材質
    const stripeLength = 1.12; // 設定斜紋長度以覆蓋平台側面高度
    const stripeWidth = 0.17; // 設定警示斜紋的條帶寬度
    const offset = stripeIndex * 1.02; // 計算每一道斜紋的間隔位置
    const frontStripe = new THREE.Mesh(new THREE.BoxGeometry(stripeWidth, stripeLength, 0.055), stripeMaterial); // 建立平台前側黃色斜紋
    frontStripe.position.set(offset, 0.31, platformSize / 2 + 0.015); // 將前側斜紋貼在深色基座表面
    frontStripe.rotation.z = -0.46; // 將前側警示條紋旋轉成斜線
    platform.add(frontStripe); // 將前側斜紋加入平台
    const backStripe = frontStripe.clone(); // 複製前側斜紋作為後側斜紋
    backStripe.position.z = -platformSize / 2 - 0.015; // 將複製斜紋移至平台後側
    platform.add(backStripe); // 將後側斜紋加入平台
    const sideStripe = new THREE.Mesh(new THREE.BoxGeometry(0.055, stripeLength, stripeWidth), stripeMaterial); // 建立平台左右兩側黃色斜紋
    sideStripe.position.set(platformSize / 2 + 0.015, 0.31, offset); // 將右側斜紋貼在平台基座表面
    sideStripe.rotation.z = -0.46; // 將右側警示條紋旋轉成斜線
    platform.add(sideStripe); // 將右側斜紋加入平台
    const oppositeStripe = sideStripe.clone(); // 複製右側斜紋作為左側斜紋
    oppositeStripe.position.x = -platformSize / 2 - 0.015; // 將複製斜紋移至平台左側
    platform.add(oppositeStripe); // 將左側斜紋加入平台
  } // 結束平台警示斜紋迴圈
  scene.add(platform); // 將完成的平台加入場景
} // 結束平台建立函式
function createBridge(startX, endX) { // 建立兩座平台之間的橋面與黃色欄杆
  const midX = (startX + endX) / 2; // 計算橋樑中心位置
  const bridgeLength = endX - startX - platformSize - 0.1; // 計算橋面跨越平台間的長度
  const bridge = new THREE.Group(); // 建立橋樑物件群組
  bridge.position.set(midX, 0, 0); // 將橋樑對準兩座平台中央
  const deck = new THREE.Mesh(new THREE.BoxGeometry(bridgeLength, 0.2, 1.8), new THREE.MeshStandardMaterial({ color: 0xe7bd37, roughness: 0.78 })); // 建立暖黃色橋面
  deck.position.y = 0.84; // 將橋面放置於平台頂面高度
  deck.castShadow = true; // 讓橋面投下陰影
  deck.receiveShadow = true; // 讓橋面接收陰影
  bridge.add(deck); // 將橋面加入橋樑
  const path = new THREE.Mesh(new THREE.BoxGeometry(bridgeLength - 0.12, 0.055, 1.48), new THREE.MeshStandardMaterial({ color: 0xb7d69a, roughness: 0.95 })); // 建立橋面中央的淺綠色步行路徑
  path.position.y = 0.97; // 將步行路徑放在橋面上方
  bridge.add(path); // 將步行路徑加入橋樑
  walkableSurfaces.push(path); // 登記橋面步行路徑供 Raycaster 點擊移動
  [-0.82, 0.82].forEach((sideZ) => { // 沿橋樑兩側配置護欄
    const rail = new THREE.Mesh(new THREE.BoxGeometry(bridgeLength, 0.11, 0.11), new THREE.MeshStandardMaterial({ color: 0xffd32f, roughness: 0.55 })); // 建立黃色水平欄杆
    rail.position.set(0, 1.8, sideZ); // 將欄杆頂部抬至橋面上方
    rail.castShadow = true; // 讓欄杆投下陰影
    bridge.add(rail); // 將欄杆加入橋樑
    for (let postIndex = 0; postIndex <= 4; postIndex += 1) { // 在欄杆下方均勻配置支柱
      const postX = -bridgeLength / 2 + (bridgeLength * postIndex) / 4; // 計算每根欄杆支柱的位置
      const post = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.82, 0.11), new THREE.MeshStandardMaterial({ color: 0xf1c62d, roughness: 0.58 })); // 建立方形黃色欄杆支柱
      post.position.set(postX, 1.34, sideZ); // 將支柱底部接到橋面
      post.castShadow = true; // 讓欄杆支柱投下陰影
      bridge.add(post); // 將支柱加入橋樑
    } // 結束欄杆支柱迴圈
  }); // 結束橋樑兩側護欄配置
  scene.add(bridge); // 將橋樑加入場景
} // 結束橋樑建立函式
function createLandscaping() { // 在平台上安排樹木、長椅與街燈
  const treeLayouts = [[[-1.85, -1.55, 0], [-1.4, 1.48, 1], [1.75, -1.55, 2]], [[-1.85, -1.55, 1], [-1.75, 1.55, 0], [1.78, 1.55, 2]], [[-1.8, -1.55, 2], [-1.55, 1.52, 1], [1.78, -1.5, 0]]]; // 定義每座平台上不同顏色的樹木位置
  treeLayouts.forEach((layout, platformIndex) => { // 逐座平台建立各自的景觀
    layout.forEach(([localX, localZ, paletteIndex], treeIndex) => createTree(platformCenters[platformIndex] + localX, 0.88, localZ, paletteIndex, treeIndex)); // 在平台邊緣建立多面體樹木
    createBench(platformCenters[platformIndex], 0.88, platformIndex % 2 === 0 ? 1.25 : -1.25); // 在每座平台中央附近放置長椅
    createLamp(platformCenters[platformIndex] + (platformIndex === 1 ? 1.25 : -0.15), 0.88, platformIndex % 2 === 0 ? -1.2 : 1.2); // 在每座平台上放置一盞街燈
  }); // 結束各平台景觀配置
} // 結束景觀建立函式
function createTree(x, groundY, z, paletteIndex, sizeIndex) { // 以圓柱樹幹和五顆多面體球拼成低多邊形樹
  const tree = new THREE.Group(); // 建立樹木群組
  tree.position.set(x, groundY, z); // 將樹木放在指定平台位置
  const trunkHeight = 1.12 + (sizeIndex % 2) * 0.16; // 依樹木種類調整樹幹高度
  const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.23, trunkHeight, 7), new THREE.MeshStandardMaterial({ color: 0x8d5734, roughness: 1 })); // 建立低多邊形棕色圓柱樹幹
  trunk.position.y = trunkHeight / 2; // 將樹幹底部放在地面
  trunk.castShadow = true; // 讓樹幹投下陰影
  tree.add(trunk); // 將樹幹加入樹木
  const greenColors = [0x4f9d55, 0x61ad58, 0x78bc61, 0x358e58, 0x8bc86d]; // 定義不同明度的綠色樹冠
  const colorfulColors = paletteIndex === 1 ? [0x9855bd, 0xb06acb, 0xc07ad5, 0x8146aa, 0xd192dc] : (paletteIndex === 2 ? [0xe87fa5, 0xf295b1, 0xdf6e9a, 0xf6a7bd, 0xd65e8c] : greenColors); // 為部分樹木使用紫色或粉紅色樹冠
  const crownPieces = [[0, 0.96, 0, 0.55], [-0.38, 1.35, 0, 0.39], [0.36, 1.34, 0.05, 0.42], [-0.13, 1.65, -0.31, 0.36], [0.13, 1.68, 0.31, 0.34]]; // 定義五顆不同大小樹冠球的排列方式
  crownPieces.forEach(([offsetX, offsetY, offsetZ, radius], pieceIndex) => { // 逐顆建立多面體樹冠
    const crown = new THREE.Mesh(new THREE.DodecahedronGeometry(radius * (1 + (sizeIndex % 3) * 0.08), 0), new THREE.MeshStandardMaterial({ color: colorfulColors[pieceIndex], flatShading: true, roughness: 0.95 })); // 建立有平面切面的多面體球樹冠
    crown.position.set(offsetX, trunkHeight * 0.66 + offsetY, offsetZ); // 將樹冠分層堆疊在樹幹頂部
    crown.rotation.set(pieceIndex * 0.3, pieceIndex * 0.7, pieceIndex * 0.18); // 為每顆樹冠提供自然的角度變化
    crown.castShadow = true; // 讓樹冠投下柔和陰影
    crown.receiveShadow = true; // 讓樹冠接收相鄰樹冠陰影
    tree.add(crown); // 將多面體樹冠加入樹木
  }); // 結束五顆樹冠建立迴圈
  scene.add(tree); // 將完整樹木加入場景
  solidObstacles.push({ x, z, radius: 0.48 }); // 設定樹幹與樹冠周圍的角色避讓區
} // 結束樹木建立函式
function createBench(x, y, z) { // 使用方塊、圓柱建立簡潔的低多邊形長椅
  const bench = new THREE.Group(); // 建立長椅群組
  bench.position.set(x, y, z); // 設定長椅在平台上的位置
  const wood = new THREE.MeshStandardMaterial({ color: 0xc78b4b, roughness: 0.86 }); // 建立暖棕色木質材質
  const metal = new THREE.MeshStandardMaterial({ color: 0x485a55, roughness: 0.7 }); // 建立深灰綠色支架材質
  const seat = new THREE.Mesh(new THREE.BoxGeometry(1.55, 0.16, 0.48), wood); // 建立長椅座面
  seat.position.y = 0.62; // 將座面放在適合乘坐的高度
  seat.castShadow = true; // 讓座面投下陰影
  bench.add(seat); // 將座面加入長椅
  const back = new THREE.Mesh(new THREE.BoxGeometry(1.55, 0.68, 0.13), wood); // 建立長椅靠背
  back.position.set(0, 1.02, -0.19); // 將靠背立在座面後方
  back.castShadow = true; // 讓靠背投下陰影
  bench.add(back); // 將靠背加入長椅
  [-0.57, 0.57].forEach((legX) => { // 在長椅兩端安裝椅腳與靠背支撐
    const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.075, 0.64, 6), metal); // 建立圓柱形金屬椅腳
    leg.position.set(legX, 0.32, 0); // 將椅腳底部放在平台
    leg.castShadow = true; // 讓椅腳投下陰影
    bench.add(leg); // 將椅腳加入長椅
    const brace = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.92, 0.1), metal); // 建立延伸至靠背的支撐架
    brace.position.set(legX, 0.76, -0.16); // 將支撐架固定在長椅兩端
    brace.castShadow = true; // 讓支撐架投下陰影
    bench.add(brace); // 將支撐架加入長椅
  }); // 結束長椅椅腳建立迴圈
  scene.add(bench); // 將完整長椅加入場景
  solidObstacles.push({ x, z, radius: 0.86 }); // 設定長椅座面與椅腳的角色避讓區
} // 結束長椅建立函式
function createLamp(x, y, z) { // 以圓柱、圓球與方塊建立低多邊形街燈
  const lamp = new THREE.Group(); // 建立街燈群組
  lamp.position.set(x, y, z); // 設定街燈在平台上的位置
  const darkMetal = new THREE.MeshStandardMaterial({ color: 0x3e5855, roughness: 0.65 }); // 建立深綠灰色燈柱材質
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.12, 2.35, 7), darkMetal); // 建立細長多邊形圓柱燈柱
  pole.position.y = 1.18; // 將燈柱底部放在平台
  pole.castShadow = true; // 讓燈柱投下陰影
  lamp.add(pole); // 將燈柱加入街燈
  const arm = new THREE.Mesh(new THREE.BoxGeometry(0.72, 0.09, 0.09), darkMetal); // 建立向外延伸的燈臂
  arm.position.set(0.3, 2.28, 0); // 將燈臂固定在燈柱頂部
  arm.castShadow = true; // 讓燈臂投下陰影
  lamp.add(arm); // 將燈臂加入街燈
  const shade = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.16, 0.36), new THREE.MeshStandardMaterial({ color: 0xf3cf65, roughness: 0.55 })); // 建立方形暖黃色燈罩
  shade.position.set(0.62, 2.19, 0); // 將燈罩安裝在燈臂外端
  shade.castShadow = true; // 讓燈罩投下陰影
  lamp.add(shade); // 將燈罩加入街燈
  const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.13, 8, 6), new THREE.MeshStandardMaterial({ color: 0xfff0a3, emissive: 0xffd769, emissiveIntensity: 0.35, flatShading: true })); // 建立發出微光的多面體燈泡
  bulb.position.set(0.62, 2.08, 0); // 將燈泡放在燈罩下方
  lamp.add(bulb); // 將燈泡加入街燈
  scene.add(lamp); // 將完整街燈加入場景
  solidObstacles.push({ x, z, radius: 0.3 }); // 設定燈柱周圍的角色避讓區
} // 結束街燈建立函式
function createCharacters() { // 建立沿著平台與橋樑移動的單車騎士及行人
  const cyclist = createRiggedCyclist(); // 建立有球形頭部及關節膠囊四肢的騎士
  cyclist.position.set(-10.2, 0.98, 0.53); // 將騎士放在第一座平台外側
  scene.add(cyclist); // 將騎士加入場景
  animatedCharacters.push({ object: cyclist, offset: 0, speed: 0.055, lane: 0.53, cyclist: true }); // 設定騎士沿平台與橋樑來回移動並啟用踩踏動畫
  const walker = createRiggedWalker(); // 建立第一位可設定外觀的膠囊造型行人
  walker.position.set(-10.2, 0.98, -0.8); // 將行人放在騎士旁邊的步道
  scene.add(walker); // 將行人加入場景
  animatedCharacters.push({ object: walker, offset: 0.47, speed: 0.035, lane: -0.8, cyclist: false }); // 設定行人沿步道往返移動並啟用交替步態
  const secondWalker = createRiggedWalker(); // 建立第二位可設定外觀的膠囊造型行人
  secondWalker.position.set(-10.2, 0.98, -1.35); // 將第二位行人放在另一條步道
  scene.add(secondWalker); // 將第二位行人加入場景
  animatedCharacters.push({ object: secondWalker, offset: 0.72, speed: 0.027, lane: -1.35, cyclist: false }); // 設定第二位行人沿步道往返移動並啟用交替步態
  playerCharacter = createRiggedWalker(); // 建立玩家可自訂外觀並控制移動的角色
  playerCharacter.position.set(0, 0.98, 0.15); // 將玩家放在中央平台的空曠步道
  scene.add(playerCharacter); // 將玩家角色加入場景
  characterActors = [playerCharacter]; // 將外觀設定限定套用至玩家角色
} // 結束路人建立函式
function createStampPoints() { // 在三座平台的步道上建立五個集章地點
  const entries = [ // 定義集章點位置、名稱與地點說明
    { x: -8.95, z: 0, name: "樹蔭步道", description: "沿著樹蔭散步，感受水面微風與綠意。"}, // 建立第一座平台的樹蔭步道集章點
    { x: -5.55, z: 0, name: "晨光長椅", description: "在長椅稍作休息，欣賞水上花園景色。"}, // 建立第一座平台的晨光長椅集章點
    { x: -0.95, z: 0, name: "花園小橋", description: "漫步通過黃色欄杆橋，連接不同的浮島。"}, // 建立中央平台的花園小橋集章點
    { x: 1.05, z: 0, name: "低多邊形花園", description: "找找紫色與粉紅色樹冠，留下旅行紀念。"}, // 建立中央平台的低多邊形花園集章點
    { x: 8.95, z: 0, name: "水岸燈塔", description: "沿著水岸前行，在溫暖街燈旁完成旅程。"} // 建立第三座平台的水岸燈塔集章點
  ]; // 結束集章點位置資料
  stampPoints = entries.map((entry, index) => { // 逐一建立地面圓圈和集章狀態
    const circleMaterial = new THREE.MeshStandardMaterial({ color: 0xef913e, roughness: 0.88, side: THREE.DoubleSide }); // 建立橘色地面集章圈材質
    const circle = new THREE.Mesh(new THREE.CircleGeometry(0.52, 32), circleMaterial); // 建立直徑約一公尺的橘色集章圓圈
    circle.rotation.x = -Math.PI / 2; // 將圓形轉為水平地面方向
    circle.position.set(entry.x, 0.89, entry.z); // 將集章圓圈放在平台表面
    circle.visible = false; // 尚未答對前隱藏圓圈填色以保持空心外觀
    circle.receiveShadow = true; // 讓圓圈接收場景柔和陰影
    scene.add(circle); // 將橘色集章圈加入場景
    const ringMaterial = new THREE.MeshBasicMaterial({ color: 0xf2a14e, side: THREE.DoubleSide }); // 建立橘色集章圈外緣材質
    const ring = new THREE.Mesh(new THREE.RingGeometry(0.48, 0.55, 32), ringMaterial); // 建立清楚可見的橘色集章圈外緣
    ring.rotation.x = -Math.PI / 2; // 將外緣轉為水平地面方向
    ring.position.set(entry.x, 0.895, entry.z); // 將外緣略微抬高避免與地面重疊
    scene.add(ring); // 將橘色外緣加入場景
    return { ...entry, position: new THREE.Vector3(entry.x, 0.89, entry.z), circle, ring, collected: false, questionIndex: 0, questionsCompleted: 0, requiredQuestions: index === entries.length - 1 ? 2 : 1, attempts: 0, wasInside: false, wrong: false }; // 保存地點資料、答題輪次及最後一點的兩題需求
  }); // 結束集章點建立迴圈
} // 結束集章地點建立函式
function createCyclist() { // 使用多面體人物、圓環車輪與圓柱車架建立腳踏車騎士
  const rider = new THREE.Group(); // 建立騎士與腳踏車的總群組
  const bikeMetal = new THREE.MeshStandardMaterial({ color: 0x356e72, metalness: 0.25, roughness: 0.6 }); // 建立青綠色腳踏車車架材質
  const tireMaterial = new THREE.MeshStandardMaterial({ color: 0x263336, roughness: 0.88 }); // 建立深色輪胎材質
  const wheelGeometry = new THREE.TorusGeometry(0.33, 0.055, 7, 12); // 建立低多邊形腳踏車輪胎
  [-0.53, 0.53].forEach((wheelX) => { // 在車架前後安裝兩個車輪
    const wheel = new THREE.Mesh(wheelGeometry, tireMaterial); // 建立一個圓環輪胎
    wheel.position.set(wheelX, 0.36, 0); // 將車輪放置於車架兩端
    wheel.castShadow = true; // 讓輪胎投下陰影
    rider.add(wheel); // 將車輪加入腳踏車
    const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 0.12, 7), new THREE.MeshStandardMaterial({ color: 0xb6c4bd, metalness: 0.4, roughness: 0.45 })); // 建立車輪中央的金屬輪軸
    hub.rotation.x = Math.PI / 2; // 讓輪軸朝向車輪兩側
    hub.position.set(wheelX, 0.36, 0); // 將輪軸放在車輪中心
    rider.add(hub); // 將輪軸加入腳踏車
  }); // 結束車輪建立迴圈
  addBeam(rider, [-0.53, 0.36, 0], [-0.12, 0.36, 0], 0.045, bikeMetal); // 建立後輪至踏板的車架管
  addBeam(rider, [-0.12, 0.36, 0], [0.05, 0.78, 0], 0.045, bikeMetal); // 建立踏板至把手的車架管
  addBeam(rider, [0.05, 0.78, 0], [-0.53, 0.36, 0], 0.045, bikeMetal); // 建立車架上管
  addBeam(rider, [0.05, 0.78, 0], [0.53, 0.36, 0], 0.045, bikeMetal); // 建立前輪支架
  addBeam(rider, [-0.12, 0.36, 0], [0.53, 0.36, 0], 0.045, bikeMetal); // 建立連接踏板與前輪的車架管
  addBeam(rider, [0.05, 0.78, 0], [0.14, 0.96, 0], 0.035, bikeMetal); // 建立把手直桿
  addBeam(rider, [0.08, 0.96, 0], [0.34, 0.96, 0], 0.035, bikeMetal); // 建立水平車把
  const seat = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.08, 0.18), new THREE.MeshStandardMaterial({ color: 0x30373a, roughness: 0.8 })); // 建立腳踏車座墊
  seat.position.set(-0.2, 0.82, 0); // 將座墊安裝在車架上方
  rider.add(seat); // 將座墊加入腳踏車
  const shirt = new THREE.Mesh(new THREE.DodecahedronGeometry(0.28, 0), new THREE.MeshStandardMaterial({ color: 0xe25b49, flatShading: true, roughness: 0.9 })); // 建立騎士的紅橘色多面體上身
  shirt.scale.set(0.82, 1.25, 0.74); // 將上身調整為坐姿比例
  shirt.position.set(-0.2, 1.16, 0); // 將上身放在腳踏車座墊上方
  shirt.castShadow = true; // 讓騎士上身投下陰影
  rider.add(shirt); // 將上身加入騎士
  addBeam(rider, [-0.29, 1.22, 0], [0.14, 0.96, 0], 0.085, new THREE.MeshStandardMaterial({ color: 0xe9bd99, roughness: 0.95 })); // 建立騎士伸向車把的手臂
  const head = new THREE.Mesh(new THREE.DodecahedronGeometry(0.19, 0), new THREE.MeshStandardMaterial({ color: 0xe9bd99, flatShading: true, roughness: 0.95 })); // 建立騎士的多面體頭部
  head.position.set(-0.12, 1.57, 0); // 將頭部放在上身上方
  head.castShadow = true; // 讓頭部投下陰影
  rider.add(head); // 將頭部加入騎士
  const helmet = new THREE.Mesh(new THREE.DodecahedronGeometry(0.2, 0), new THREE.MeshStandardMaterial({ color: 0xf4ca45, flatShading: true, roughness: 0.8 })); // 建立騎士的黃色安全帽
  helmet.scale.set(1.1, 0.65, 1); // 將安全帽調整為貼合頭部的形狀
  helmet.position.set(-0.12, 1.68, 0); // 將安全帽放在頭部上方
  rider.add(helmet); // 將安全帽加入騎士
  return rider; // 回傳完整腳踏車騎士群組
} // 結束腳踏車騎士建立函式
function createWalker(shirtColor, skinColor) { // 建立由多面球體與圓柱四肢組成的步行人物
  const walker = new THREE.Group(); // 建立行人群組
  const shirtMaterial = new THREE.MeshStandardMaterial({ color: shirtColor, flatShading: true, roughness: 0.9 }); // 建立行人衣服材質
  const skinMaterial = new THREE.MeshStandardMaterial({ color: skinColor, flatShading: true, roughness: 0.95 }); // 建立行人膚色材質
  const body = new THREE.Mesh(new THREE.DodecahedronGeometry(0.29, 0), shirtMaterial); // 建立行人的多面體上身
  body.scale.set(0.8, 1.35, 0.72); // 將上身調整為直立比例
  body.position.y = 1.2; // 將上身放在腿部上方
  body.castShadow = true; // 讓上身投下陰影
  walker.add(body); // 將上身加入行人
  const head = new THREE.Mesh(new THREE.DodecahedronGeometry(0.19, 0), skinMaterial); // 建立行人的多面體頭部
  head.position.y = 1.64; // 將頭部放在上身頂部
  head.castShadow = true; // 讓頭部投下陰影
  walker.add(head); // 將頭部加入行人
  const hair = new THREE.Mesh(new THREE.DodecahedronGeometry(0.2, 0), new THREE.MeshStandardMaterial({ color: 0x48382f, flatShading: true, roughness: 1 })); // 建立行人的深棕色多面體頭髮
  hair.scale.set(1.05, 0.65, 1); // 將頭髮調整為頭頂髮型
  hair.position.y = 1.77; // 將頭髮放在頭部上方
  walker.add(hair); // 將頭髮加入行人
  const limbs = new THREE.MeshStandardMaterial({ color: 0x384b55, roughness: 0.95 }); // 建立深色褲子與四肢材質
  const leftLeg = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.09, 0.62, 6), limbs); // 建立行人的左腿
  leftLeg.position.set(-0.12, 0.48, 0); // 將左腿放在身體左側
  leftLeg.rotation.z = 0.08; // 為左腿增加自然行走角度
  leftLeg.castShadow = true; // 讓左腿投下陰影
  walker.add(leftLeg); // 將左腿加入行人
  const rightLeg = leftLeg.clone(); // 複製左腿作為右腿
  rightLeg.position.x = 0.12; // 將複製腿移至身體右側
  rightLeg.rotation.z = -0.08; // 讓右腿朝相反方向擺動
  walker.add(rightLeg); // 將右腿加入行人
  const arm = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.07, 0.52, 6), skinMaterial); // 建立行人的手臂
  arm.position.set(0.29, 1.2, 0); // 將手臂放在身體側面
  arm.rotation.z = -0.4; // 讓手臂呈現自然擺動的姿勢
  arm.castShadow = true; // 讓手臂投下陰影
  walker.add(arm); // 將手臂加入行人
  const otherArm = arm.clone(); // 複製手臂作為另一側手臂
  otherArm.position.x = -0.29; // 將複製手臂移至身體另一側
  otherArm.rotation.z = 0.4; // 讓另一側手臂呈現交錯步行姿勢
  walker.add(otherArm); // 將另一側手臂加入行人
  return walker; // 回傳完整步行人物群組
} // 結束步行人物建立函式
function createRiggedCyclist() { // 建立安裝在腳踏車上的可設定角色
  const rider = new THREE.Group(); // 建立騎士與腳踏車的根群組
  const bikeMaterial = new THREE.MeshStandardMaterial({ color: 0x356e72, metalness: 0.2, roughness: 0.65 }); // 建立青綠色腳踏車車架材質
  const tireMaterial = new THREE.MeshStandardMaterial({ color: 0x263336, roughness: 0.88 }); // 建立深色車輪材質
  const wheels = []; // 保存前後車輪以同步車輛移動方向旋轉
  [-0.53, 0.53].forEach((wheelX) => { // 在車架前後安裝兩個車輪
    const wheel = new THREE.Group(); // 建立可旋轉的車輪總成
    wheel.position.set(wheelX, 0.36, 0); // 將車輪總成放在車架前後端
    const tire = new THREE.Mesh(new THREE.TorusGeometry(0.33, 0.055, 7, 12), tireMaterial); // 建立低多邊形圓環輪胎
    tire.castShadow = true; // 讓輪胎投下陰影
    wheel.add(tire); // 將輪胎加入車輪總成
    for (let spokeIndex = 0; spokeIndex < 4; spokeIndex += 1) { // 在車輪內配置八根可見輻條
      const spoke = new THREE.Mesh(new THREE.BoxGeometry(0.025, 0.56, 0.025), bikeMaterial); // 建立一根由輪軸通往輪圈的輻條
      spoke.rotation.z = spokeIndex * Math.PI / 4; // 均勻旋轉輻條形成八個方向
      wheel.add(spoke); // 將輻條加入可旋轉車輪總成
    } // 結束車輪輻條建立迴圈
    const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.12, 8), bikeMaterial); // 建立車輪中央輪軸
    hub.rotation.x = Math.PI / 2; // 將輪軸調整為沿車輪寬度方向
    wheel.add(hub); // 將輪軸加入車輪總成
    rider.add(wheel); // 將車輪總成加入腳踏車
    wheels.push(wheel); // 保存整個車輪供後續旋轉動畫使用
  }); // 結束車輪建立迴圈
  addBeam(rider, [-0.53, 0.36, 0], [-0.12, 0.36, 0], 0.045, bikeMaterial); // 建立後輪至踏板的車架管
  addBeam(rider, [-0.12, 0.36, 0], [0.05, 0.78, 0], 0.045, bikeMaterial); // 建立踏板至把手的車架管
  addBeam(rider, [0.05, 0.78, 0], [-0.53, 0.36, 0], 0.045, bikeMaterial); // 建立車架上管
  addBeam(rider, [0.05, 0.78, 0], [0.53, 0.36, 0], 0.045, bikeMaterial); // 建立前輪支架
  addBeam(rider, [-0.12, 0.36, 0], [0.53, 0.36, 0], 0.045, bikeMaterial); // 建立踏板至前輪的車架管
  addBeam(rider, [0.05, 0.78, 0], [0.14, 0.96, 0], 0.035, bikeMaterial); // 建立把手直桿
  addBeam(rider, [0.14, 0.96, -0.34], [0.14, 0.96, 0.34], 0.035, bikeMaterial); // 沿車身左右方向安裝水平車把
  const seat = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.08, 0.18), new THREE.MeshStandardMaterial({ color: 0x30373a, roughness: 0.8 })); // 建立腳踏車座墊
  seat.position.set(-0.2, 0.82, 0); // 將座墊安裝在車架上方
  rider.add(seat); // 將座墊加入腳踏車
  const crankArms = []; // 保存左右曲柄以同步雙腳踏板循環
  [-0.14, 0.14].forEach((sideZ, index) => { // 在車架左右兩側建立相位相反的曲柄
    const crank = new THREE.Group(); // 建立以中軸為中心的曲柄旋轉群組
    crank.position.set(-0.12, 0.36, sideZ); // 將曲柄安裝在腳踏車中軸兩側
    const arm = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.32, 0.045), bikeMaterial); // 建立向下延伸的曲柄臂
    arm.position.y = -0.16; // 將曲柄臂中心放在中軸下方
    arm.castShadow = true; // 讓曲柄臂投下陰影
    crank.add(arm); // 將曲柄臂加入旋轉群組
    const pedal = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.055, 0.09), new THREE.MeshStandardMaterial({ color: 0xc9a94f, roughness: 0.78 })); // 建立供騎士踩踏的橫向踏板
    pedal.position.y = -0.32; // 將踏板安裝在曲柄末端
    pedal.castShadow = true; // 讓踏板投下陰影
    crank.add(pedal); // 將踏板加入曲柄旋轉群組
    rider.add(crank); // 將曲柄群組安裝在腳踏車上
    crankArms.push(crank); // 保存曲柄供踩踏動畫同步旋轉
  }); // 結束左右曲柄建立迴圈
  const rig = createRiggedCharacter(true); // 建立騎士的膠囊身體、球形頭與分段肢體
  rider.add(rig.root); // 將騎士骨架放在腳踏車上
  rider.userData.rig = rig; // 保存四肢關節群組以供動畫更新
  rider.userData.appearance = rig.appearance; // 保存外觀材質與可切換配件
  rider.userData.bikeMotion = { wheels, crankArms, previousProgress: null, wheelAngle: 0 }; // 保存車輪滾動位置及曲柄動畫狀態
  return rider; // 回傳完整腳踏車騎士
} // 結束腳踏車騎士建立函式
function createRiggedWalker() { // 建立可設定外觀的雙足行人
  const rig = createRiggedCharacter(false); // 建立行人的膠囊身體及關節四肢
  rig.root.userData.rig = rig; // 保存四肢關節群組以供動畫更新
  rig.root.userData.appearance = rig.appearance; // 保存外觀材質與可切換配件
  return rig.root; // 回傳完整行人角色
} // 結束行人角色建立函式
function createRiggedCharacter(isCyclist) { // 建立球頭、膠囊軀幹及肩肘腕髖膝踝關節
  const root = new THREE.Group(); // 建立角色根群組供路線移動及朝向控制
  const skinMaterial = new THREE.MeshStandardMaterial({ color: 0xe2b79b, roughness: 0.94 }); // 建立柔和膚色材質
  const shirtMaterial = new THREE.MeshStandardMaterial({ color: characterSettings.shirtColor, roughness: 0.9 }); // 建立可選色的上衣材質
  const hairMaterial = new THREE.MeshStandardMaterial({ color: characterSettings.hairColor, roughness: 1 }); // 建立可選色的頭髮材質
  const trouserMaterial = new THREE.MeshStandardMaterial({ color: 0x384b55, roughness: 0.95 }); // 建立深色褲子材質
  const body = createCapsule(0.9, 0.24, shirtMaterial); // 建立零點九高的膠囊身體
  body.position.y = 1.2; // 將身體中心放在骨盆與肩膀之間
  root.add(body); // 將膠囊身體加入角色
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.3, 16, 12), skinMaterial); // 建立球形頭部並使直徑與身體高度符合一比一點五
  head.position.y = 1.86; // 將頭部放在身體頂部
  head.castShadow = true; // 讓頭部投下陰影
  root.add(head); // 將頭部加入角色
  const hair = new THREE.Mesh(new THREE.SphereGeometry(0.31, 14, 8, 0, Math.PI * 2, 0, Math.PI * 0.56), hairMaterial); // 建立頭頂半球髮型
  hair.scale.set(1, 0.8, 1.08); // 將髮型調整為貼合頭部的圓弧
  hair.position.y = 1.9; // 將髮型放在頭部上半部
  root.add(hair); // 將頭髮加入角色
  const hat = new THREE.Group(); // 建立可切換的帽子配件群組
  const hatMaterial = new THREE.MeshStandardMaterial({ color: 0xf0c65e, roughness: 0.82 }); // 建立柔和黃色帽子材質
  const crown = new THREE.Mesh(new THREE.SphereGeometry(0.31, 12, 8, 0, Math.PI * 2, 0, Math.PI / 2), hatMaterial); // 建立圓潤半球帽冠
  crown.scale.y = 0.82; // 將帽冠壓低成帽子形狀
  crown.position.y = 2.12; // 將帽冠放在頭頂
  hat.add(crown); // 將帽冠加入帽子
  const brim = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.36, 0.065, 12), hatMaterial); // 建立帽子下緣
  brim.position.y = 2.08; // 將帽沿放在頭部上方
  hat.add(brim); // 將帽沿加入帽子
  root.add(hat); // 將帽子加入角色
  const backpack = new THREE.Group(); // 建立可切換的背包群組
  const bagMaterial = new THREE.MeshStandardMaterial({ color: 0xb86b48, roughness: 0.92 }); // 建立棕橘色背包材質
  const bagBody = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.55, 0.22), bagMaterial); // 建立背包主體
  bagBody.position.set(0, 1.18, 0.29); // 將背包放在人物背後
  bagBody.castShadow = true; // 讓背包投下陰影
  backpack.add(bagBody); // 將背包主體加入背包
  const bagPocket = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.2, 0.08), new THREE.MeshStandardMaterial({ color: 0xd89562, roughness: 0.94 })); // 建立背包外側口袋
  bagPocket.position.set(0, 1.08, 0.44); // 將口袋放在背包後側
  backpack.add(bagPocket); // 將口袋加入背包
  root.add(backpack); // 將背包加入角色
  const leftArm = createLimb(root, -0.34, 1.48, 0.44, 0.38, skinMaterial, isCyclist ? -0.88 : 0); // 建立左臂肩肘腕關節與膠囊手掌
  const rightArm = createLimb(root, 0.34, 1.48, 0.44, 0.38, skinMaterial, isCyclist ? -0.88 : 0); // 建立右臂肩肘腕關節與膠囊手掌
  const leftLeg = createLimb(root, -0.14, 0.78, 0.43, 0.38, trouserMaterial, isCyclist ? 0 : 0, isCyclist ? -0.2 : 0); // 建立左腿髖膝踝關節與膠囊鞋並調整騎士髖部
  const rightLeg = createLimb(root, 0.14, 0.78, 0.43, 0.38, trouserMaterial, isCyclist ? 0 : 0, isCyclist ? -0.2 : 0); // 建立右腿髖膝踝關節與膠囊鞋並調整騎士髖部
  const pet = createPet(); // 建立預設隱藏的陪伴寵物模型
  pet.position.set(-0.22, 0, 0.62); // 將寵物放在人物身側並隨角色移動
  root.add(pet); // 將寵物加入角色群組
  const appearance = { shirtMaterial, hairMaterial, hat, backpack, pet }; // 保存外觀材質及可切換配件
  return { root, appearance, leftArm, rightArm, leftLeg, rightLeg, isCyclist }; // 回傳角色骨架與外觀控制物件
} // 結束角色骨架建立函式
function createCapsule(totalHeight, radius, material) { // 以圓柱及兩端球體組合膠囊造型
  const capsule = new THREE.Group(); // 建立膠囊零件群組
  const cylinderHeight = Math.max(totalHeight - radius * 2, 0.01); // 計算膠囊中段圓柱高度
  const cylinder = new THREE.Mesh(new THREE.CylinderGeometry(radius, radius, cylinderHeight, 10), material); // 建立圓柱形膠囊中段
  cylinder.castShadow = true; // 讓膠囊中段投下陰影
  capsule.add(cylinder); // 將中段加入膠囊
  const upperCap = new THREE.Mesh(new THREE.SphereGeometry(radius, 10, 8), material); // 建立膠囊上端圓頭
  upperCap.position.y = cylinderHeight / 2; // 將上端圓頭放在圓柱頂端
  upperCap.castShadow = true; // 讓上端圓頭投下陰影
  capsule.add(upperCap); // 將上端圓頭加入膠囊
  const lowerCap = new THREE.Mesh(new THREE.SphereGeometry(radius, 10, 8), material); // 建立膠囊下端圓頭
  lowerCap.position.y = -cylinderHeight / 2; // 將下端圓頭放在圓柱底端
  lowerCap.castShadow = true; // 讓下端圓頭投下陰影
  capsule.add(lowerCap); // 將下端圓頭加入膠囊
  return capsule; // 回傳完整膠囊群組
} // 結束膠囊建立函式
function createLimb(parent, side, pivotY, upperHeight, lowerHeight, material, initialAngle, originX) { // 建立含根關節、肘膝關節與腕踝關節的肢體
  const shoulder = new THREE.Group(); // 建立肩膀或髖部根關節
  shoulder.position.set(originX || 0, pivotY, side); // 將根關節放在身體左右兩側並可設定前後位置
  shoulder.rotation.z = initialAngle; // 設定騎士握把或騎乘姿勢
  parent.add(shoulder); // 將根關節加入人物
  const joint = new THREE.Mesh(new THREE.SphereGeometry(0.105, 10, 8), material); // 建立肩膀或髖部球形關節
  shoulder.add(joint); // 將球形根關節加入肢體
  const upper = createCapsule(upperHeight, 0.105, material); // 建立膠囊上臂或大腿
  upper.position.y = -upperHeight / 2; // 將上肢中心放在根關節下方
  shoulder.add(upper); // 將上肢膠囊掛在根關節下
  const elbow = new THREE.Group(); // 建立肘部或膝部旋轉關節群組
  elbow.position.y = -upperHeight; // 將彎曲關節接在上肢末端
  shoulder.add(elbow); // 將彎曲關節掛在上肢
  const elbowJoint = new THREE.Mesh(new THREE.SphereGeometry(0.085, 10, 8), material); // 建立肘部或膝部球形關節
  elbow.add(elbowJoint); // 將彎曲球形關節加入肢體
  const lower = createCapsule(lowerHeight, 0.08, material); // 建立膠囊前臂或小腿
  lower.position.y = -lowerHeight / 2; // 將下肢中心放在彎曲關節下方
  elbow.add(lower); // 將下肢膠囊掛在肘膝關節下
  const wrist = new THREE.Group(); // 建立手腕或腳踝關節群組
  wrist.position.y = -lowerHeight; // 將末端關節接在前臂或小腿末端
  elbow.add(wrist); // 將腕踝關節掛在肘膝關節下
  const wristJoint = new THREE.Mesh(new THREE.SphereGeometry(0.065, 10, 8), material); // 建立手腕或腳踝球形關節
  wrist.add(wristJoint); // 將腕踝球形關節加入末端
  const handOrFoot = createCapsule(0.22, 0.075, material); // 建立膠囊手掌或鞋子
  handOrFoot.rotation.z = Math.PI / 2; // 將末端膠囊轉為手掌或腳掌方向
  handOrFoot.position.set(0, -0.06, -0.025); // 將末端膠囊放在腕踝關節前端
  wrist.add(handOrFoot); // 將手掌或鞋子掛在腕踝關節
  return { shoulder, elbow, wrist }; // 回傳根關節、彎曲關節及腕踝關節以供動畫使用
} // 結束肢體建立函式
function animatePedalLeg(leg, phase) { // 以雙連桿逆向運動學讓腳踝沿圓形踏板軌跡移動
  const upperLength = 0.43; // 取得大腿膠囊與膝關節之間的長度
  const lowerLength = 0.38; // 取得小腿膠囊與腳踝之間的長度
  const hipX = -0.2; // 取得騎士髖關節相對車架的位置
  const hipY = 0.78; // 取得騎士髖關節高度
  const crankX = -0.12; // 取得腳踏車曲柄中軸的水平位置
  const crankY = 0.36; // 取得腳踏車曲柄中軸的垂直位置
  const crankRadius = 0.16; // 設定曲柄半徑並符合腳踏板長度
  const targetX = crankX + crankRadius * Math.cos(phase); // 計算腳踝隨曲柄向前或向後移動的位置
  const targetY = crankY + crankRadius * Math.sin(phase); // 計算腳踝隨曲柄上下循環的位置
  const deltaX = targetX - hipX; // 計算髖關節至踏板位置的前後距離
  const deltaY = targetY - hipY; // 計算髖關節至踏板位置的垂直距離
  const distance = THREE.MathUtils.clamp(Math.hypot(deltaX, deltaY), Math.abs(upperLength - lowerLength) + 0.001, upperLength + lowerLength - 0.001); // 將踏板距離限制在腿部可觸及範圍
  const kneeAngle = -Math.acos(THREE.MathUtils.clamp((distance * distance - upperLength * upperLength - lowerLength * lowerLength) / (2 * upperLength * lowerLength), -1, 1)); // 選擇膝蓋朝車頭方向彎曲的負角度解
  const upperAngle = Math.atan2(deltaY, deltaX) + Math.atan2(lowerLength * Math.sin(-kneeAngle), upperLength + lowerLength * Math.cos(kneeAngle)); // 以正確膝蓋彎曲方向解出大腿角度
  leg.shoulder.rotation.z = upperAngle + Math.PI / 2; // 讓大腿從向下姿勢轉向踏板的前後循環路徑
  leg.elbow.rotation.z = kneeAngle; // 讓膝蓋依照踏板高低自然彎曲
  leg.wrist.rotation.z = -leg.shoulder.rotation.z - kneeAngle; // 讓腳掌大致保持水平並跟隨踏板移動
} // 結束腳踏踩踏姿勢計算函式
function animateArmToHandle(arm, targetX, targetY) { // 以雙連桿逆向運動學將手腕放到車把握把上
  const upperLength = 0.44; // 設定上臂關節至肘部的膠囊長度
  const lowerLength = 0.38; // 設定前臂肘部至手腕的膠囊長度
  const shoulderX = arm.shoulder.position.x; // 讀取肩關節在角色前後方向的位置
  const shoulderY = arm.shoulder.position.y; // 讀取肩關節高度
  const deltaX = targetX - shoulderX; // 計算肩關節至握把的前後距離
  const deltaY = targetY - shoulderY; // 計算肩關節至握把的垂直距離
  const distance = THREE.MathUtils.clamp(Math.hypot(deltaX, deltaY), Math.abs(upperLength - lowerLength) + 0.001, upperLength + lowerLength - 0.001); // 將握把距離限制在手臂可及範圍
  const elbowAngle = Math.acos(THREE.MathUtils.clamp((distance * distance - upperLength * upperLength - lowerLength * lowerLength) / (2 * upperLength * lowerLength), -1, 1)); // 依照握把位置計算肘部彎曲角
  const upperAngle = Math.atan2(deltaY, deltaX) - Math.atan2(lowerLength * Math.sin(elbowAngle), upperLength + lowerLength * Math.cos(elbowAngle)); // 以雙連桿求出上臂指向握把的方向
  arm.shoulder.rotation.z = upperAngle + Math.PI / 2; // 將肩關節轉向車把所在的前方
  arm.elbow.rotation.z = elbowAngle; // 將肘關節彎至手腕正好接觸車把
  arm.wrist.rotation.z = -arm.shoulder.rotation.z - arm.elbow.rotation.z; // 調整手腕讓手掌朝向握把並保持穩定
} // 結束騎士手臂握把姿勢計算函式
function createPet() { // 建立可隨角色移動的低多邊形膠囊小狗
  const pet = new THREE.Group(); // 建立寵物根群組
  const fur = new THREE.MeshStandardMaterial({ color: 0xd09b65, flatShading: true, roughness: 0.94 }); // 建立淺棕色毛皮材質
  const darkFur = new THREE.MeshStandardMaterial({ color: 0x80553e, roughness: 0.94 }); // 建立深棕色耳朵與鼻子材質
  const body = createCapsule(0.48, 0.17, fur); // 建立寵物的膠囊身體
  body.rotation.z = Math.PI / 2; // 將寵物膠囊身體轉成水平
  body.position.y = 0.38; // 將寵物身體放在地面上方
  pet.add(body); // 將身體加入寵物
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.19, 10, 8), fur); // 建立寵物球形頭部
  head.position.set(0.23, 0.48, -0.01); // 將頭部放在身體前端
  pet.add(head); // 將頭部加入寵物
  const ear = new THREE.Mesh(new THREE.SphereGeometry(0.09, 8, 6), darkFur); // 建立寵物下垂耳朵
  ear.scale.set(0.7, 1.35, 0.7); // 將耳朵拉長成柔軟形狀
  ear.position.set(0.17, 0.6, 0.12); // 將耳朵放在頭部側面
  pet.add(ear); // 將耳朵加入寵物
  const nose = new THREE.Mesh(new THREE.SphereGeometry(0.055, 8, 6), darkFur); // 建立寵物深色鼻子
  nose.position.set(0.4, 0.46, -0.01); // 將鼻子放在頭部前端
  pet.add(nose); // 將鼻子加入寵物
  [-0.13, 0.13].forEach((legX) => { // 在寵物兩側安裝短腿
    const leg = createCapsule(0.24, 0.055, fur); // 建立膠囊短腿
    leg.position.set(legX, 0.17, 0); // 將短腿放在寵物身體下方
    pet.add(leg); // 將短腿加入寵物
  }); // 結束寵物短腿建立迴圈
  return pet; // 回傳完整寵物群組
} // 結束寵物建立函式
function setupCharacterControls() { // 綁定頁面角色設定控制器
  const shirtInput = document.getElementById("shirt-color"); // 取得上衣顏色控制器
  const hairInput = document.getElementById("hair-color"); // 取得頭髮顏色控制器
  const hatInput = document.getElementById("wear-hat"); // 取得帽子顯示控制器
  const backpackInput = document.getElementById("wear-backpack"); // 取得背包顯示控制器
  const petInput = document.getElementById("bring-pet"); // 取得寵物顯示控制器
  if (!shirtInput || !hairInput || !hatInput || !backpackInput || !petInput) return; // 元件不存在時保留場景預設外觀
  shirtInput.value = characterSettings.shirtColor; // 設定上衣顏色初始值
  hairInput.value = characterSettings.hairColor; // 設定頭髮顏色初始值
  hatInput.checked = characterSettings.hat; // 設定帽子初始勾選狀態
  backpackInput.checked = characterSettings.backpack; // 設定背包初始勾選狀態
  petInput.checked = characterSettings.pet; // 設定寵物初始勾選狀態
  shirtInput.addEventListener("input", () => { characterSettings.shirtColor = shirtInput.value; applyCharacterSettings(); publishPlayerAppearance(); }); // 顏色變更時更新角色並同步外觀
  hairInput.addEventListener("input", () => { characterSettings.hairColor = hairInput.value; applyCharacterSettings(); publishPlayerAppearance(); }); // 頭髮顏色變更時更新角色並同步外觀
  hatInput.addEventListener("change", () => { characterSettings.hat = hatInput.checked; applyCharacterSettings(); publishPlayerAppearance(); }); // 切換帽子時更新角色並同步外觀
  backpackInput.addEventListener("change", () => { characterSettings.backpack = backpackInput.checked; applyCharacterSettings(); publishPlayerAppearance(); }); // 切換背包時更新角色並同步外觀
  petInput.addEventListener("change", () => { characterSettings.pet = petInput.checked; applyCharacterSettings(); publishPlayerAppearance(); }); // 切換寵物時更新角色並同步外觀
  applyCharacterSettings(); // 初始化所有角色的可選服裝和配件
} // 結束角色設定綁定函式
function applyCharacterSettings() { // 將外觀設定即時套用到場景所有角色
  characterActors.forEach((actor) => { // 逐一更新每位行人與騎士
    const appearance = actor.userData.appearance; // 取得角色外觀材質及配件群組
    if (!appearance) return; // 略過尚未建立外觀資料的角色
    appearance.shirtMaterial.color.set(characterSettings.shirtColor); // 更新上衣顏色
    appearance.hairMaterial.color.set(characterSettings.hairColor); // 更新頭髮顏色
    appearance.hat.visible = characterSettings.hat; // 依控制選項顯示或隱藏帽子
    appearance.backpack.visible = characterSettings.backpack; // 依控制選項顯示或隱藏背包
    appearance.pet.visible = characterSettings.pet; // 依控制選項顯示或隱藏寵物
  }); // 結束角色外觀套用迴圈
} // 結束外觀設定套用函式
function setupPlayerControls() { // 綁定玩家暱稱與移動提示控制器
  const nicknameInput = document.getElementById("player-nickname"); // 取得玩家暱稱輸入欄位
  if (!nicknameInput) return; // 玩家暱稱欄位不存在時保留預設暱稱
  nicknameInput.value = playerNickname; // 將輸入欄位設為目前玩家暱稱
  nicknameInput.maxLength = 12; // 將暱稱輸入上限設為老師伺服器允許的十二個字元
  nicknameInput.addEventListener("input", () => { playerNickname = nicknameInput.value.slice(0, 12); }); // 即時更新暱稱並限制最多十二個字元
} // 結束玩家控制器綁定函式
function syncRemotePlayers(players) { // 依官方玩家快照建立、更新及移除遠端角色
  if (!scene || !Array.isArray(players)) return; // 場景未建立或伺服器資料格式錯誤時不更新角色
  const activeIds = new Set(); // 記錄本次伺服器快照仍在線的玩家識別碼
  players.forEach((player) => { // 逐一處理伺服器提供的玩家快照
    if (!player || player.me || (window.MP && player.id === window.MP.me) || player.id === undefined || !Number.isFinite(Number(player.x)) || !Number.isFinite(Number(player.z))) return; // 略過自己及座標或識別碼無效的資料
    const id = String(player.id); // 將伺服器識別碼統一轉成 Map 字串鍵值
    activeIds.add(id); // 將目前在線玩家加入保留清單
    let remote = remotePlayers.get(id); // 取得已建立的遠端角色
    if (!remote) { // 玩家第一次出現在快照時建立角色模型
      const object = createRiggedWalker(); // 建立低多邊形行人角色
      object.position.set(Number(player.x), 0.98, Number(player.z)); // 將角色放至伺服器回報位置
      scene.add(object); // 將遠端角色加入 Three.js 場景
      const look = Number.isInteger(Number(player.look)) ? Number(player.look) : 0; // 取得有效的伺服器角色編號
      const palette = ["#3d7899", "#a55348", "#667d4f", "#86659b", "#bb7b42", "#4c8584"]; // 定義不同角色編號的預設上衣顏色
      object.userData.appearance.shirtMaterial.color.set(palette[Math.abs(look) % palette.length]); // 依角色編號套用預設上衣顏色
      remote = { id, object, name: "", targetX: Number(player.x), targetZ: Number(player.z), targetRotation: Number(player.r) || 0, look }; // 保存角色模型、名稱及平滑移動目標
      remotePlayers.set(id, remote); // 將新建立的角色存入在線玩家集合
      if (remoteAppearanceData.has(id)) applyRemoteAppearance(id, remoteAppearanceData.get(id)); // 套用先前先抵達的自訂外觀訊息
    } // 結束新遠端角色建立
    remote.name = String(player.name || "玩家").slice(0, 12); // 更新伺服器暱稱並限制畫面顯示長度
    remote.targetX = Number(player.x); // 更新遠端角色水平移動目標
    remote.targetZ = Number(player.z); // 更新遠端角色縱深移動目標
    remote.targetRotation = Number.isFinite(Number(player.r)) ? Number(player.r) : remote.targetRotation; // 更新遠端角色面向角度
    remote.look = Number.isInteger(Number(player.look)) ? Number(player.look) : remote.look; // 更新伺服器角色編號
  }); // 結束伺服器玩家快照處理
  remotePlayers.forEach((remote, id) => { // 清除已離開房間的遠端角色
    if (activeIds.has(id)) return; // 仍在線的角色保留在場景
    scene.remove(remote.object); // 將離線玩家角色移出 Three.js 場景
    remotePlayers.delete(id); // 移除離線玩家狀態
    remoteAppearanceData.delete(id); // 移除離線玩家暫存的外觀資料
  }); // 結束離線玩家清除
} // 結束遠端玩家快照同步函式
function applyRemoteAppearance(senderId, appearanceData) { // 驗證並套用官方自訂訊息中的遠端角色外觀
  if (senderId === undefined || !appearanceData || typeof appearanceData !== "object") return; // 忽略來源或資料格式無效的自訂訊息
  const id = String(senderId); // 將自訂訊息來源識別碼統一為字串
  const appearance = { // 建立僅含允許欄位的外觀資料
    shirtColor: /^#[0-9a-f]{6}$/i.test(appearanceData.shirtColor) ? appearanceData.shirtColor : null, // 僅接受六碼十六進位上衣顏色
    hairColor: /^#[0-9a-f]{6}$/i.test(appearanceData.hairColor) ? appearanceData.hairColor : null, // 僅接受六碼十六進位頭髮顏色
    hat: typeof appearanceData.hat === "boolean" ? appearanceData.hat : null, // 僅接受布林帽子顯示狀態
    backpack: typeof appearanceData.backpack === "boolean" ? appearanceData.backpack : null, // 僅接受布林背包顯示狀態
    pet: typeof appearanceData.pet === "boolean" ? appearanceData.pet : null // 僅接受布林寵物顯示狀態
  }; // 結束自訂外觀資料驗證
  remoteAppearanceData.set(id, appearance); // 暫存經過驗證的外觀供新加入角色使用
  const remote = remotePlayers.get(id); // 取得已建立的遠端角色
  if (!remote) return; // 角色尚未加入快照時保留外觀供建立後套用
  const actorAppearance = remote.object.userData.appearance; // 取得遠端角色材質與配件群組
  if (appearance.shirtColor) actorAppearance.shirtMaterial.color.set(appearance.shirtColor); // 套用驗證後的上衣顏色
  if (appearance.hairColor) actorAppearance.hairMaterial.color.set(appearance.hairColor); // 套用驗證後的頭髮顏色
  if (appearance.hat !== null) actorAppearance.hat.visible = appearance.hat; // 套用驗證後的帽子狀態
  if (appearance.backpack !== null) actorAppearance.backpack.visible = appearance.backpack; // 套用驗證後的背包狀態
  if (appearance.pet !== null) actorAppearance.pet.visible = appearance.pet; // 套用驗證後的寵物狀態
} // 結束遠端角色外觀套用函式
function handleSceneWheel(event) { // 使用滾輪縮放 3D 場景並阻止頁面捲動
  event.preventDefault(); // 避免瀏覽器頁面因場景縮放而上下移動
  adjustViewSize(event.deltaY); // 將滾輪方向傳入既有場景縮放控制
} // 結束場景滾輪事件處理函式
function handleSceneClick(event) { // 處理地圖點擊與集章標籤點擊
  if (event.button !== 0 || cameraPointerMoved || !playerCharacter) { cameraPointerMoved = false; return; } // 忽略非左鍵、鏡頭拖曳或未建立玩家的事件
  const clickX = event.clientX; // 取得點擊位置的畫面水平座標
  const clickY = event.clientY; // 取得點擊位置的畫面垂直座標
  const clickedAnswer = quizAnswerHits.find((hit) => clickX >= hit.left && clickX <= hit.right && clickY >= hit.top && clickY <= hit.bottom); // 檢查點擊位置是否落在目前數學題的答案按鈕
  if (clickedAnswer) { submitQuizAnswer(clickedAnswer.optionIndex); return; } // 點擊答案選項後立即檢查答案並更新地點進度
  const clickedLabel = stampLabelHits.find((hit) => clickX >= hit.left && clickX <= hit.right && clickY >= hit.top && clickY <= hit.bottom); // 檢查點擊位置是否落在 p5.js 集章膠囊標籤
  if (clickedLabel) { startPlayerMove(stampPoints[clickedLabel.index].position, clickedLabel.index); return; } // 點擊標籤時讓玩家走向該集章點
  const pointer = new THREE.Vector2((clickX / window.innerWidth) * 2 - 1, -(clickY / window.innerHeight) * 2 + 1); // 將滑鼠位置轉換為 Three.js 標準化座標
  const raycaster = new THREE.Raycaster(); // 建立用來從攝影機投射地圖點擊射線的工具
  raycaster.setFromCamera(pointer, camera); // 依攝影機與滑鼠位置設定射線
  scene.updateMatrixWorld(true); // 更新平台及橋面世界矩陣以取得正確射線交點
  const intersections = raycaster.intersectObjects(walkableSurfaces, false); // 只偵測玩家可行走的平台頂面與橋面
  const target = intersections.find((hit) => isWalkablePosition(hit.point.x, hit.point.z) && !isBlockedPosition(hit.point.x, hit.point.z)); // 選取未被邊界或障礙物阻擋的第一個地面交點
  if (target) startPlayerMove(target.point, null); // 點擊平台或橋面時讓玩家走向射線命中的座標
} // 結束地圖點擊事件處理函式
function startPlayerMove(target, stampIndex) { // 設定玩家前往地圖位置或指定集章點
  if (!playerCharacter) return; // 玩家角色尚未建立時不設定移動目標
  playerDestination = new THREE.Vector3(target.x, playerCharacter.position.y, target.z); // 保存目標水平位置並保持角色高度
  if (stampIndex !== null) selectedStampIndex = stampIndex; // 點擊集章標籤時切換至該地點說明
} // 結束玩家移動目標設定函式
function submitQuizAnswer(optionIndex) { // 檢查目前數學選擇題的作答結果
  if (!activeQuiz) return; // 沒有顯示中的考題時忽略答案輸入
  const stamp = stampPoints[activeQuiz.stampIndex]; // 取得目前考題所屬的集章地點
  const question = quizQuestionBanks[activeQuiz.stampIndex][activeQuiz.questionIndex]; // 取得目前顯示的數學題目
  if (optionIndex === question.answer) { // 答案正確時累計該地點題數與全局進度
    stamp.questionsCompleted += 1; // 記錄此地點已答對的題數
    multiplayerCorrectCount = Math.min(6, multiplayerCorrectCount + 1); // 累計答對題數並限制在伺服器六題範圍內
    if (stamp.attempts === 0) firstTryCorrectCount = Math.min(multiplayerCorrectCount, firstTryCorrectCount + 1); // 首次答對才增加伺服器首次答對統計
    stamp.attempts = 0; // 開始下一道題前重設作答次數
    stamp.wrong = false; // 清除先前答錯的叉號狀態
    if (window.MP && window.MP.joined) window.MP.progress(multiplayerCorrectCount, firstTryCorrectCount); // 使用官方進度 API 更新伺服器排行榜資料
    if (stamp.questionsCompleted >= stamp.requiredQuestions) { // 所需題目全數答對後才完成該地點
      stamp.collected = true; // 標記此地點所有指定題目均已答對
      stamp.circle.visible = true; // 顯示實心橘色地面圓圈作為答對印記
      activeQuiz = null; // 關閉已完成地點的題目面板
      return; // 完成此地點答題處理
    } // 結束地點完成條件檢查
    stamp.questionIndex = (stamp.questionIndex + 1) % quizQuestionBanks[activeQuiz.stampIndex].length; // 同一地點切換至下一道題以完成六題要求
    activeQuiz = { stampIndex: activeQuiz.stampIndex, questionIndex: stamp.questionIndex }; // 留在最後一個地點立即顯示第二道考題
    return; // 完成答題處理
  } // 結束正確答案處理
  stamp.wrong = true; // 設定此地點進度顯示答錯叉號
  stamp.attempts += 1; // 記錄本題曾答錯以供首次答對統計使用
  stamp.questionIndex = (stamp.questionIndex + 1) % quizQuestionBanks[activeQuiz.stampIndex].length; // 將題目索引往後移以便下次重返時抽出不同題目
  activeQuiz = null; // 答錯後立即隱藏題目並等待玩家離開再走回此地點
} // 結束數學選擇題作答函式
function isWalkablePosition(x, z) { // 檢查目標是否位於平台或橋樑的可行走區域
  const platformHalf = (platformSize - 0.12) / 2 - playerCollisionRadius; // 設定平台邊緣內縮以保留玩家安全空間
  const platforms = platformCenters.map((centerX, index) => ({ x: centerX, z: index === 0 ? -0.25 : (index === 2 ? 0.25 : 0) })); // 建立各平台的世界座標中心
  const onPlatform = platforms.some((platform) => Math.abs(x - platform.x) <= platformHalf && Math.abs(z - platform.z) <= platformHalf); // 檢查目標是否位於扣除邊緣安全距離的方形平台範圍
  const bridgeJoinMargin = 0.2; // 為橋台接縫保留小幅重疊以免玩家卡在平台與橋面縫隙
  const onBridge = ((x >= -4.45 - playerCollisionRadius - bridgeJoinMargin && x <= -2.75 + playerCollisionRadius + bridgeJoinMargin) || (x >= 2.75 - playerCollisionRadius - bridgeJoinMargin && x <= 4.45 + playerCollisionRadius + bridgeJoinMargin)) && Math.abs(z) <= 0.74 - playerCollisionRadius; // 檢查目標是否位於橋面及平台接縫的安全範圍
  return onPlatform || onBridge; // 只允許玩家在平台及橋面上移動
} // 結束可行走位置判斷函式
function isBlockedPosition(x, z) { // 檢查玩家位置是否與樹木、長椅或路燈碰撞
  return solidObstacles.some((obstacle) => Math.hypot(x - obstacle.x, z - obstacle.z) < obstacle.radius + playerCollisionRadius); // 使用圓形碰撞區避免角色穿過景物
} // 結束障礙物碰撞判斷函式
function updatePlayer(deltaSeconds, elapsed, p) { // 更新玩家移動、朝向、步態及集章碰撞
  if (!playerCharacter) return; // 玩家角色尚未建立時略過更新
  const rig = playerCharacter.userData.rig; // 取得玩家角色的階層式肢體骨架
  const activeElement = document.activeElement; // 取得目前操作中的頁面控制項
  const typing = activeElement && (activeElement.matches("input, textarea, select") || activeElement.isContentEditable); // 避免輸入暱稱或調整設定時觸發遊戲移動
  const horizontal = typing ? 0 : (Number(p.keyIsDown(p.RIGHT_ARROW)) - Number(p.keyIsDown(p.LEFT_ARROW))); // 取得玩家按下方向鍵的左右輸入
  const vertical = typing ? 0 : (Number(p.keyIsDown(p.UP_ARROW)) - Number(p.keyIsDown(p.DOWN_ARROW))); // 取得玩家按下方向鍵的前後輸入
  const keyboardLength = Math.hypot(horizontal, vertical); // 計算方向鍵輸入長度以正規化斜向移動
  let dx = 0; // 初始化玩家本影格的水平移動方向
  let dz = 0; // 初始化玩家本影格的縱深移動方向
  if (keyboardLength > 0) { // 有按下方向鍵時依鏡頭方位換算遊戲世界移動方向
    playerDestination = null; // 手動操作時取消先前滑鼠指定的自動移動目標
    const sideX = Math.cos(cameraAzimuth); // 計算相對鏡頭的畫面右方世界向量 X 分量
    const sideZ = -Math.sin(cameraAzimuth); // 計算相對鏡頭的畫面右方世界向量 Z 分量
    const forwardX = -Math.sin(cameraAzimuth); // 計算相對鏡頭的畫面上方世界向量 X 分量
    const forwardZ = -Math.cos(cameraAzimuth); // 計算相對鏡頭的畫面上方世界向量 Z 分量
    dx = (sideX * horizontal + forwardX * vertical) / keyboardLength; // 依斜視角換算並正規化玩家水平移動方向
    dz = (sideZ * horizontal + forwardZ * vertical) / keyboardLength; // 依斜視角換算並正規化玩家縱深移動方向
  } // 結束方向鍵輸入座標換算
  let moving = keyboardLength > 0 || playerDestination !== null; // 判斷玩家是否由方向鍵或滑鼠目標控制
  let stride = 0; // 初始化玩家步行動畫的擺動幅度
  if (keyboardLength > 0) { // 方向鍵控制時持續以角色步行速度移動
    const moveDistance = 2.15 * deltaSeconds; // 依玩家步行速度計算本影格移動距離
    movePlayerWithCollision(dx * moveDistance, dz * moveDistance); // 移動玩家並在平台邊界或障礙旁逐軸滑行
  } else if (playerDestination) { // 滑鼠指定目標時自動沿直線前進並處理碰撞滑行
    dx = playerDestination.x - playerCharacter.position.x; // 計算玩家到目標的水平距離
    dz = playerDestination.z - playerCharacter.position.z; // 計算玩家到目標的縱深距離
    const distance = Math.hypot(dx, dz); // 計算玩家到目標的平面距離
    if (distance <= 0.08) { playerCharacter.position.x = playerDestination.x; playerCharacter.position.z = playerDestination.z; playerDestination = null; moving = false; } // 抵達目標時停止自動移動
    else { // 尚未抵達時依角色行走速度移動
      const step = Math.min(distance, 2.15 * deltaSeconds); // 計算本影格移動距離並避免越過目標
      dx /= distance; // 將水平位移正規化為前進方向
      dz /= distance; // 將縱深位移正規化為前進方向
      if (!movePlayerWithCollision(dx * step, dz * step)) playerDestination = null; // 受阻且無法滑行時停止以免角色卡在障礙物前
    } // 結束滑鼠目標移動判斷
  } // 結束玩家移動控制方式判斷
  if (moving) { // 角色移動時更新面向與步態相位
    if (Math.hypot(dx, dz) > 0) playerCharacter.rotation.y = Math.atan2(-dz, dx); // 讓角色正面朝向實際移動方向
    stride = Math.sin(elapsed * 8.5); // 計算玩家行走時自然交替的肢體相位
  } // 結束玩家行走更新
  if (rig) { // 有骨架時依移動狀態更新肢體動作
    rig.leftArm.shoulder.rotation.z = moving ? -stride * 0.48 : 0; // 行走時讓左臂與左腿反相擺動
    rig.rightArm.shoulder.rotation.z = moving ? stride * 0.48 : 0; // 行走時讓右臂與右腿反相擺動
    rig.leftArm.elbow.rotation.z = moving ? 0.16 + Math.max(0, stride) * 0.18 : 0.12; // 讓左肘配合步態自然彎曲
    rig.rightArm.elbow.rotation.z = moving ? 0.16 + Math.max(0, -stride) * 0.18 : 0.12; // 讓右肘配合步態自然彎曲
    rig.leftLeg.shoulder.rotation.z = moving ? stride * 0.52 : 0; // 行走時讓左腿向前後跨步
    rig.rightLeg.shoulder.rotation.z = moving ? -stride * 0.52 : 0; // 行走時讓右腿與左腿交替跨步
    rig.leftLeg.elbow.rotation.z = moving ? Math.max(0, -stride) * 0.48 : 0; // 左腿後擺時彎曲膝關節
    rig.rightLeg.elbow.rotation.z = moving ? Math.max(0, stride) * 0.48 : 0; // 右腿後擺時彎曲膝關節
    rig.leftLeg.wrist.rotation.z = moving ? stride * 0.08 : 0; // 讓左腳踝隨步伐調整角度
    rig.rightLeg.wrist.rotation.z = moving ? -stride * 0.08 : 0; // 讓右腳踝隨步伐調整角度
  } // 結束玩家肢體動畫更新
  stampPoints.forEach((stamp, index) => { // 逐一檢查玩家是否走進集章圓圈
    const isInside = Math.hypot(playerCharacter.position.x - stamp.position.x, playerCharacter.position.z - stamp.position.z) <= 0.56; // 判斷玩家是否走進此地點的答題範圍
    if (!isInside) { // 玩家離開地點時關閉該處題目並解除進入狀態
      stamp.wasInside = false; // 記錄玩家已離開以允許下次進入時出題
      if (activeQuiz && activeQuiz.stampIndex === index) activeQuiz = null; // 離開答題地點時隱藏題目但保留目前題目索引
      return; // 跳過目前地點的進入檢查
    } // 結束離開地點處理
    if (!stamp.wasInside && !stamp.collected) { // 玩家第一次走進未完成地點時顯示目前數學題
      stamp.wasInside = true; // 記錄玩家已進入此地點避免題目每影格重複開啟
      stamp.wrong = false; // 開始新題時清除上一次的答錯提示
      selectedStampIndex = index; // 記錄目前答題地點
      activeQuiz = { stampIndex: index, questionIndex: stamp.questionIndex }; // 顯示此地點目前輪替到的數學題目
    } // 結束進入地點時的題目顯示
  }); // 結束玩家集章碰撞檢查
  if (window.MP && window.MP.joined) window.MP.move(playerCharacter.position.x, playerCharacter.position.z, playerCharacter.rotation.y); // 使用官方位置 API 回報玩家座標與面向
} // 結束玩家角色更新函式
function updateRemoteCharacters(elapsed, deltaSeconds) { // 平滑更新其他玩家位置、朝向及行走姿勢
  const blend = 1 - Math.exp(-deltaSeconds * 12); // 計算與影格率無關的位置緩動比例
  remotePlayers.forEach((remote) => { // 逐一更新已在線的遠端人物
    const object = remote.object; // 取得遠端角色模型
    const distance = Math.hypot(remote.targetX - object.position.x, remote.targetZ - object.position.z); // 計算遠端角色到伺服器新位置的距離
    object.position.x += (remote.targetX - object.position.x) * blend; // 平滑插值更新水平位置
    object.position.z += (remote.targetZ - object.position.z) * blend; // 平滑插值更新縱深位置
    const angleDelta = Math.atan2(Math.sin(remote.targetRotation - object.rotation.y), Math.cos(remote.targetRotation - object.rotation.y)); // 計算跨越角度邊界的最短面向差
    object.rotation.y += angleDelta * blend; // 平滑插值更新角色面向
    const rig = object.userData.rig; // 取得遠端角色的關節骨架
    if (!rig) return; // 骨架不存在時不更新行走動畫
    const stride = distance > 0.035 ? Math.sin(elapsed * 8) : 0; // 角色移動時產生步態，不移動時恢復站立
    rig.leftArm.shoulder.rotation.z = -stride * 0.42; // 讓遠端角色左臂配合步態擺動
    rig.rightArm.shoulder.rotation.z = stride * 0.42; // 讓遠端角色右臂交錯擺動
    rig.leftLeg.shoulder.rotation.z = stride * 0.48; // 讓遠端角色左腿配合步態跨步
    rig.rightLeg.shoulder.rotation.z = -stride * 0.48; // 讓遠端角色右腿交錯跨步
  }); // 結束遠端角色動畫更新
} // 結束遠端人物平滑更新函式
function movePlayerWithCollision(dx, dz) { // 移動玩家並在障礙及平台邊緣採逐軸滑行
  if (!playerCharacter) return false; // 玩家角色不存在時回報無法移動
  const x = playerCharacter.position.x; // 保存玩家目前水平座標
  const z = playerCharacter.position.z; // 保存玩家目前縱深座標
  const canOccupy = (nextX, nextZ) => isWalkablePosition(nextX, nextZ) && !isBlockedPosition(nextX, nextZ); // 同時檢查平台範圍與障礙物碰撞
  if (canOccupy(x + dx, z + dz)) { playerCharacter.position.x += dx; playerCharacter.position.z += dz; return true; } // 斜向路徑可通過時直接移動
  const obstacle = solidObstacles.find((item) => Math.hypot(x + dx - item.x, z + dz - item.z) < item.radius + playerCollisionRadius); // 找出造成本次前進路徑受阻的景物
  if (obstacle) { // 遇到圓形障礙物時先把移動方向投影到障礙邊緣切線
    const normalX = x - obstacle.x; // 計算玩家相對障礙物中心的水平法線
    const normalZ = z - obstacle.z; // 計算玩家相對障礙物中心的縱深法線
    const normalLength = Math.hypot(normalX, normalZ) || 1; // 正規化法線並避免除以零
    const unitNormalX = normalX / normalLength; // 取得水平單位法線
    const unitNormalZ = normalZ / normalLength; // 取得縱深單位法線
    const inwardMotion = dx * unitNormalX + dz * unitNormalZ; // 計算是否正朝障礙物內部移動
    if (inwardMotion < 0) { // 僅移除會穿入障礙物的移動分量
      const slideX = dx - inwardMotion * unitNormalX; // 保留沿障礙物表面的水平滑行分量
      const slideZ = dz - inwardMotion * unitNormalZ; // 保留沿障礙物表面的縱深滑行分量
      if (canOccupy(x + slideX, z + slideZ)) { playerCharacter.position.x += slideX; playerCharacter.position.z += slideZ; return true; } // 沿障礙物切線滑行並避開樹木及設施
    } // 結束障礙物切線投影判斷
  } // 結束障礙物邊緣滑行
  let moved = false; // 記錄逐軸滑行是否成功
  if (canOccupy(x + dx, z)) { playerCharacter.position.x += dx; moved = true; } // 水平方向受阻時保留可通過的縱深方向
  if (canOccupy(playerCharacter.position.x, z + dz)) { playerCharacter.position.z += dz; moved = true; } // 縱深方向受阻時保留可通過的水平方向
  return moved; // 回報本影格是否至少沿一軸成功移動
} // 結束玩家碰撞滑行函式
function addBeam(parent, start, end, radius, material) { // 以圓柱連接兩點以構成車架或人物手臂
  const startVector = new THREE.Vector3(start[0], start[1], start[2]); // 將起點座標轉成 Three.js 向量
  const endVector = new THREE.Vector3(end[0], end[1], end[2]); // 將終點座標轉成 Three.js 向量
  const direction = new THREE.Vector3().subVectors(endVector, startVector); // 計算圓柱對準的方向向量
  const beam = new THREE.Mesh(new THREE.CylinderGeometry(radius, radius, direction.length(), 7), material); // 建立連接兩點的多邊形圓柱
  beam.position.copy(startVector).add(endVector).multiplyScalar(0.5); // 將圓柱移至起點與終點的中間
  beam.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), direction.normalize()); // 將圓柱旋轉至連接方向
  beam.castShadow = true; // 讓連接圓柱投下陰影
  parent.add(beam); // 將圓柱加入指定的物件群組
  return beam; // 回傳已建立的連接圓柱
} // 結束圓柱連接函式
function renderScene(frameDelta, p) { // 由 p5.js 主迴圈更新角色、攝影機並渲染 Three.js 畫面
  if (!renderer || !scene || !camera) return; // 場景尚未初始化時略過此次繪製
  const elapsed = sceneClock ? sceneClock.getElapsedTime() : frameDelta / 1000; // 取得場景動畫經過的秒數
  const deltaSeconds = Math.min(Math.max(frameDelta / 1000, 0), 0.05); // 限制單影格移動時間避免切回頁面時角色瞬移
  animatedCharacters.forEach((character) => { // 逐一更新每位移動角色
    const cycle = (elapsed * character.speed + character.offset) % 2; // 計算角色往返路線的循環進度
    const progress = cycle <= 1 ? cycle : 2 - cycle; // 讓角色在路線兩端折返
    character.object.position.x = -10.2 + progress * 20.4; // 將角色沿三座平台與橋樑移動
    character.object.position.z = character.lane + Math.sin(elapsed * 2 + character.offset * 5) * 0.035; // 加入輕微自然的步行路線起伏
    const travelDirection = cycle <= 1 ? 1 : -1; // 以路線循環方向作為角色目前移動方向
    character.object.rotation.y = travelDirection > 0 ? 0 : Math.PI; // 讓腳踏車車架前軸與角色正面始終朝向實際行進方向
    const rig = character.object.userData.rig; // 取得角色的肩肘腕髖膝踝關節骨架
    if (!rig) return; // 沒有關節骨架時略過肢體動畫
    const phase = elapsed * 7 + character.offset * 8; // 計算此角色獨立的四肢擺動相位
    const swing = Math.sin(phase); // 計算週期性前後擺動幅度
    const oppositeSwing = Math.sin(phase + Math.PI); // 計算另一側肢體的反向擺動幅度
    if (character.cyclist) { // 讓騎士雙手固定握住沿車身左右方向安裝的車把
      animateArmToHandle(rig.leftArm, 0.14, 0.96); // 將左手關節精確對準車把左側握把
      animateArmToHandle(rig.rightArm, 0.14, 0.96); // 將右手關節精確對準車把右側握把
    } else { // 讓步行路人的手臂與對側腿交錯擺動
      rig.leftArm.shoulder.rotation.z = oppositeSwing * 0.48; // 讓左臂與左腿反相擺動以形成自然步態
      rig.rightArm.shoulder.rotation.z = swing * 0.48; // 讓右臂與右腿反相擺動以形成自然步態
      rig.leftArm.elbow.rotation.z = 0.16 + Math.max(0, -oppositeSwing) * 0.18; // 彎曲左肘並配合對側腿的步態
      rig.rightArm.elbow.rotation.z = 0.16 + Math.max(0, -swing) * 0.18; // 彎曲右肘並配合對側腿的步態
      rig.leftArm.wrist.rotation.z = oppositeSwing * 0.1; // 讓行人左手腕配合交錯擺臂輕微轉動
      rig.rightArm.wrist.rotation.z = swing * 0.1; // 讓行人右手腕配合交錯擺臂輕微轉動
    } // 結束騎士握把與行人擺臂動畫分流
    if (character.cyclist) { // 依照曲柄角度計算騎士雙腳繞踏板循環的姿勢
      const cadence = elapsed * 5.2 + character.offset * Math.PI * 2; // 設定平順且連續的踏板轉動相位
      const bikeMotion = character.object.userData.bikeMotion; // 取得腳踏車曲柄與車輪動畫狀態
      const pedalPhase = cadence - Math.PI / 2; // 將向下的曲柄初始方向轉換為踏板圓周角度
      bikeMotion.crankArms[0].rotation.z = cadence; // 讓近側曲柄沿圓周旋轉
      bikeMotion.crankArms[1].rotation.z = cadence + Math.PI; // 讓遠側曲柄與近側相差半圈
      animatePedalLeg(rig.leftLeg, pedalPhase); // 依照近側踏板位置計算左腿姿勢
      animatePedalLeg(rig.rightLeg, pedalPhase + Math.PI); // 讓右腿追隨相反側踏板形成連續踩踏
      const previousProgress = bikeMotion.previousProgress === null ? progress : bikeMotion.previousProgress; // 初始化或取得腳踏車上一影格路線進度
      const traveledDistance = (progress - previousProgress) * 20.4; // 計算腳踏車本影格實際移動距離
      bikeMotion.wheelAngle -= Math.abs(traveledDistance) / 0.33; // 依實際路程更新車輪在車架前進方向上的滾動角
      bikeMotion.wheels.forEach((wheel) => { wheel.rotation.z = bikeMotion.wheelAngle; }); // 讓前後車輪沿車身朝向同步滾動
      bikeMotion.previousProgress = progress; // 保存本影格位置供下一影格計算滾動距離
    } else { // 讓步行角色以左右交錯的前後跨步方式行走
      rig.leftLeg.shoulder.rotation.z = swing * 0.52; // 讓左腿沿前進方向向前後擺動
      rig.rightLeg.shoulder.rotation.z = oppositeSwing * 0.52; // 讓右腿與左腿反相向前後擺動
      rig.leftLeg.elbow.rotation.z = Math.max(0, -swing) * 0.48; // 左腿後擺時彎曲膝關節
      rig.rightLeg.elbow.rotation.z = Math.max(0, -oppositeSwing) * 0.48; // 右腿後擺時彎曲膝關節
      rig.leftLeg.wrist.rotation.z = -swing * 0.08; // 讓左腳踝隨步伐調整方向
      rig.rightLeg.wrist.rotation.z = -oppositeSwing * 0.08; // 讓右腳踝隨步伐調整方向
    } // 結束騎乘與步行角色的腳部動畫分流
  }); // 結束移動角色更新迴圈
  updatePlayer(deltaSeconds, elapsed, p); // 更新玩家方向鍵、滑鼠目標、碰撞滑行、步態與集章狀態
  updateRemoteCharacters(elapsed, deltaSeconds); // 平滑更新伺服器同步的遠端玩家角色
  if (playerCharacter) { // 玩家建立後讓攝影機平滑跟隨其所在位置
    cameraFollowTarget.set(playerCharacter.position.x, 1.2, playerCharacter.position.z); // 將攝影機目標中心移至玩家所在的平台位置
    cameraTarget.lerp(cameraFollowTarget, 1 - Math.exp(-deltaSeconds * 4)); // 以與影格率無關的緩動速度平滑追蹤玩家
    updateCameraOrbit(); // 保留目前旋轉角度與縮放並套用新的跟隨中心
  } // 結束攝影機平滑跟隨
  renderer.render(scene, camera); // 使用透視攝影機繪製完整 3D 場景
} // 結束場景繪製函式
function initializeCameraOrbit() { // 從初始攝影機座標計算環繞視角參數
  const offset = new THREE.Vector3().subVectors(camera.position, cameraTarget); // 計算攝影機相對注視點的位置
  cameraDistance = offset.length(); // 保存攝影機到場景中心的固定距離
  cameraAzimuth = Math.atan2(offset.x, offset.z); // 計算攝影機初始水平方位角
  cameraElevation = Math.atan2(offset.y, Math.hypot(offset.x, offset.z)); // 計算攝影機初始向下俯視角度
  cameraElevation = THREE.MathUtils.clamp(cameraElevation, minCameraElevation, maxCameraElevation); // 將初始角度限制在十五至五十度
  updateCameraOrbit(); // 將環繞參數套用至攝影機位置與朝向
} // 結束攝影機環繞初始化函式
function updateCameraOrbit() { // 依照方位角與俯視角度重新定位透視攝影機
  const horizontalDistance = cameraDistance * Math.cos(cameraElevation); // 計算攝影機與注視點之間的水平距離
  camera.position.set(cameraTarget.x + horizontalDistance * Math.sin(cameraAzimuth), cameraTarget.y + cameraDistance * Math.sin(cameraElevation), cameraTarget.z + horizontalDistance * Math.cos(cameraAzimuth)); // 根據環繞角度設定攝影機座標
  camera.lookAt(cameraTarget); // 讓攝影機持續注視平台中央
} // 結束攝影機環繞更新函式
function handleCameraPointerDown(event) { // 左鍵按下時開始記錄攝影機旋轉拖曳
  if (event.button !== 0 || !event.isPrimary) return; // 忽略右鍵、中鍵與非主要指標
  event.preventDefault(); // 避免左鍵拖曳選取頁面內容
  cameraDragging = true; // 設定攝影機進入拖曳狀態
  cameraPointerMoved = false; // 重設本次按壓的拖曳判斷旗標
  activePointerId = event.pointerId; // 記錄本次拖曳使用的指標識別碼
  lastPointerX = event.clientX; // 記錄拖曳起始的水平位置
  lastPointerY = event.clientY; // 記錄拖曳起始的垂直位置
  renderer.domElement.style.cursor = "grabbing"; // 將游標改為抓取中狀態
  renderer.domElement.setPointerCapture(event.pointerId); // 即使游標移出畫布也持續接收拖曳事件
} // 結束左鍵按下事件處理函式
function handleCameraPointerMove(event) { // 拖曳時依照滑鼠移動更新水平及垂直視角
  if (!cameraDragging || event.pointerId !== activePointerId) return; // 只處理目前有效的攝影機拖曳指標
  event.preventDefault(); // 避免拖曳時觸發瀏覽器預設操作
  const deltaX = event.clientX - lastPointerX; // 計算滑鼠水平移動距離
  const deltaY = event.clientY - lastPointerY; // 計算滑鼠垂直移動距離
  if (Math.abs(deltaX) > 2 || Math.abs(deltaY) > 2) cameraPointerMoved = true; // 指標移動超過兩像素時視為攝影機拖曳而非地圖點擊
  cameraAzimuth -= deltaX * 0.006; // 左右拖曳時繞場景水平旋轉攝影機
  cameraElevation = THREE.MathUtils.clamp(cameraElevation - deltaY * 0.006, minCameraElevation, maxCameraElevation); // 上下拖曳調整俯視角且限制在十五至五十度
  lastPointerX = event.clientX; // 更新最近一次滑鼠水平位置
  lastPointerY = event.clientY; // 更新最近一次滑鼠垂直位置
  updateCameraOrbit(); // 即時更新攝影機位置及注視方向
} // 結束拖曳移動事件處理函式
function handleCameraPointerEnd(event) { // 左鍵放開或指標取消時結束攝影機拖曳
  if (!cameraDragging || (event.pointerId !== undefined && event.pointerId !== activePointerId)) return; // 忽略與目前拖曳無關的指標事件
  cameraDragging = false; // 清除攝影機拖曳狀態
  activePointerId = null; // 清除目前使用中的指標識別碼
  if (renderer) renderer.domElement.style.cursor = "grab"; // 將游標恢復為可抓取狀態
} // 結束攝影機拖曳事件處理函式
function adjustViewSize(wheelDelta) { // 依照滑鼠滾輪調整攝影機 viewSize 縮放
  viewSize = THREE.MathUtils.clamp(viewSize * (wheelDelta > 0 ? 0.9 : 1.1), 0.58, 1.8); // 限制鏡頭縮放範圍避免過近或過遠
  camera.zoom = viewSize; // 將 viewSize 套用至透視攝影機
  camera.updateProjectionMatrix(); // 更新攝影機投影矩陣以反映縮放
} // 結束鏡頭縮放函式
function resizeScene(width, height) { // 依照瀏覽器視窗尺寸調整攝影機和畫布
  if (!renderer || !camera) return; // 場景尚未建立時不執行尺寸更新
  renderer.setSize(width, height); // 更新 Three.js 畫布尺寸
  camera.aspect = width / Math.max(height, 1); // 更新攝影機寬高比例並避免除以零
  camera.updateProjectionMatrix(); // 套用新的攝影機比例
} // 結束視窗尺寸調整函式
