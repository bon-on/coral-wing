// Short mission text: an opening, one line before each later sector, an ending.
const Story = {
  opening: [
    "The Crimson Fleet has sealed\noff the Pacific. Island by island,\nthe lights are going out.\n\nCoral Wing is the last squadron.\nBreak through ten sectors and\nbring down Sovereign, their flagship.",
    "붉은 함대가 태평양을 봉쇄했다.\n섬들의 불빛이 하나씩 꺼져 간다.\n\n남은 비행대는 산호 편대뿐.\n열 곳의 전선을 뚫고\n기함 소버린을 격추하라.",
  ],
  // Shown while choosing an upgrade. The first entry leads into sector 2.
  sectors: [
    ["The strait is open. Refugee ships are\ncrossing the shoals. Guard their sky.",
      "해협이 열렸다. 피난선이 여울을 건넌다.\n그들의 하늘을 지켜라."],
    ["We caught a signal. The fleet is hiding\na base somewhere in the glaciers.",
      "적의 무전을 잡았다.\n빙하 협곡 어딘가에 비밀 기지가 있다."],
    ["The base was empty but for one blueprint:\nEclipse, built to burn whole cities.",
      "기지에 남은 것은 설계도 한 장.\n도시를 통째로 태울 병기, 이클립스."],
    ["Eclipse runs on volcanic fuel.\nCut off the mines in the rift.",
      "이클립스의 연료는 화산에서 나온다.\n열곡의 채굴장을 끊어라."],
    ["The mines blew, and ash hides the sun.\nThey cannot see us coming. Push on.",
      "채굴장이 폭발해 재가 해를 가렸다.\n적도 우리를 보지 못한다. 돌파하라."],
    ["The fleet fled into the storm, sure that\nno pilot would follow. Follow them.",
      "함대가 폭풍 속으로 달아났다.\n따라올 조종사는 없다고 믿으면서."],
    ["Past the storm lie our home waters.\nTime to take the reef back.",
      "폭풍 너머는 고향 바다.\n빼앗긴 산호초를 되찾을 시간이다."],
    ["Lights are returning to the islands.\nEclipse waits inside the citadel.",
      "섬들에 불빛이 돌아오고 있다.\n이클립스는 네온 요새 안에 있다."],
    ["Eclipse has fallen. Sovereign launches\neverything it has left. End this.",
      "이클립스는 무너졌다. 소버린이\n남은 전력을 모두 띄운다. 끝내자."],
  ],
  ending: [
    "Sovereign sinks beneath the waves.\nThe islands light up, one by one.\nCoral Wing, come home.",
    "소버린이 파도 아래로 가라앉는다.\n섬마다 다시 불이 켜진다.\n산호 편대, 귀환하라.",
  ],
};
