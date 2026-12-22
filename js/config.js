// Everything denki changes by hand lives here and in data/donors.json.
export const DONATE_URL = 'https://www.privat24.ua/send/l1tk2';   // link to the PrivatBank envelope, starts with https://
export const PRICE_TEXT = 'Ukrainian bank page. English is at the bottom'; // shown next to the donate button once the link is set
export const YOUTUBE_URL = 'https://www.youtube.com/@deenkinaii';
export const TIKTOK_URL = 'https://www.tiktok.com/@denkinaii';

// youtube: the part after /shorts/ in the video's address. null shows a poster instead.
const tiktok = id => `${TIKTOK_URL}/video/${id}`;
export const VIDEOS = {
  kuroko:   {youtube:'jwEbv2yzGyY', full:tiktok('7669491293801729301')},
  haikyuu:  {youtube:'MkAdvLn38Ag', full:tiktok('7708531695862959368')},
  bluelock: {youtube:'IGxj74DaOLw', full:tiktok('7686249658003328276')},
  jjk:      {youtube:'Pj5gJiJ2glc', full:tiktok('7593679171646164280')},
  edit1:    {name:'Gachiakuta', color:'#ffd27a', youtube:'AFfUaxodrJg', full:tiktok('7675444368857156884')},
  edit2:    {name:'Mixtape', color:'#7683f5', youtube:'ATeGh0HkJ7M', full:tiktok('7721513189099310344')},
};
