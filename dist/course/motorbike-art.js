const palette = {
  ink:'#23373b', shade:'#3b5450', tree:'#4e6a57', leaf:'#63805d', leafLight:'#8ba471',
  grass:'#9ca875', curb:'#b5ae92', road:'#858775', line:'#c5b898',
  soil:'#c7b080', sand:'#d7c198', cream:'#f0dbac', white:'#f9ebc9',
  tiles:'#884f43', red:'#ac6650', rust:'#c88662', timber:'#59483e',
  green:'#527870', teal:'#76968a', glass:'#adbd9c', blue:'#31535b', amber:'#f6ca74',
  skin:'#d79564', lightSkin:'#f2ba84'
};

export const stops = {
  home:{x:49, y:93},
  bike:{x:98, y:95},
  clinic:{x:184, y:92}
};
export const start = {x:49, y:96, direction:'south', stride:0};

const obstacles = [
  [0,0,240,12], [0,14,15,71], [18,25,60,63], [84,24,40,43],
  [0,134,240,10], [135,23,105,62], [12,104,17,13], [92,79,24,11],
  [217,88,20,14]
];

export function walkable(x, y) {
  return x >= 7 && x <= 232 && y >= 16 && y <= 130 &&
    !obstacles.some(([left, top, width, height]) => x >= left && x < left + width && y >= top && y < top + height);
}

const front = [
  '....IIII....', '...IIIIII...', '..IHHHHHII..', '..IHHHHHHI..', '..IHISIHII..',
  '...SHHHSS...', '....SHS.....', '..IILLLII...', '.ILLALLLLI..', '.ILLLLLLLI..',
  '.SHLLLLLHS..', '.SHIIDIIHS..', '...IDDDI....', '...IIDI.....', '...I..I.....'
];
const back = [
  '....IIII....', '...IIIIII...', '..IIIIIIII..', '..IIIIDDII..', '..IIIIIIII..',
  '...IIIII....', '....SHS.....', '..IILLLII...', '.ILIAALILI..', '.ILIAALILI..',
  '.SHIAAAIHS..', '.SHIIDIIHS..', '...IDDDI....', '...IIDI.....', '...I..I.....'
];
const side = [
  '....IIII....', '...IIIIII...', '...IIIHHHI..', '..IIIIHHHI..', '..IIHHHISH..',
  '...IIHHHHS..', '....SHSS....', '...ILLII....', '...ILLAI....', '..IILLLLI...',
  '..IALHLLI...', '...ISHLDI...', '....IDDI....', '....IDI.....', '....I.I.....'
];
// The rider puts one hand over their side and lowers their head. Keep the
// silhouette separate from the parked bike so it cannot read as mounting.
const bracedPose = [
  '............', '............', '.....IIII...', '....IIIIII..',
  '....IHHHHI..', '....IIHSHH..', '...IISSHS...', '..IILSSII...',
  '..ILLLLII...', '..ILLHLSI...', '..ILHHSII...', '...IIDDI....',
  '...IDDDI....', '...IIDI.....', '..II..II....'
];
const heroColors = {I:'ink',H:'lightSkin',S:'skin',L:'teal',A:'cream',D:'blue'};

export function streetArtist(canvas) {
  const ctx = canvas.getContext('2d');
  ctx.imageSmoothingEnabled = false;
  const box = (x,y,w,h,c) => {
    ctx.fillStyle = palette[c];
    ctx.fillRect(x,y,w,h);
  };

  function tree(x,y,size=1) {
    const b=(dx,dy,w,h,c)=>box(x+dx*size,y+dy*size,w*size,h*size,c);
    b(2,16,23,8,'shade'); b(6,15,3,10,'timber'); b(9,17,2,5,'soil');
    b(0,6,22,12,'tree'); b(3,2,18,16,'tree'); b(7,0,12,19,'tree');
    b(2,6,15,9,'leaf'); b(5,3,12,10,'leaf'); b(9,2,5,5,'leafLight');
    b(3,7,4,4,'leafLight'); b(14,8,5,5,'leafLight'); b(6,14,4,3,'leaf');
    b(8,5,2,1,'cream'); b(15,13,2,1,'grass');
  }
  function pot(x,y) {
    box(x,y+6,9,3,'shade'); box(x+1,y+4,6,5,'tiles'); box(x,y+4,8,2,'rust');
    box(x+3,y,2,5,'tree'); box(x+1,y+1,3,2,'leaf'); box(x+5,y,3,2,'leafLight');
  }
  function window(x,y,width) {
    box(x,y,width,13,'shade'); box(x+1,y+1,width-2,10,'green');
    box(x+2,y+2,width-5,4,'glass'); box(x+width-5,y+1,2,10,'teal');
    box(x-1,y+11,width+2,2,'soil');
  }
  function roof(x,y,width,height) {
    box(x+3,y+height+1,width-3,3,'shade');
    box(x,y+5,width,height-5,'tiles'); box(x+4,y+2,width-8,height-2,'red');
    box(x+8,y,width-16,3,'rust');
    for(let row=5;row<height;row+=4) {
      box(x+2,y+row,width-4,1,'tiles');
      for(let offset=(row%8===1?4:8);offset<width-4;offset+=8) box(x+offset,y+row+1,1,3,'rust');
    }
    box(x,y+height-2,width,2,'timber');
  }
  function house() {
    box(19,64,61,24,'shade'); box(21,60,55,25,'timber');
    box(23,59,50,22,'soil'); box(24,61,49,5,'sand');
    for(let y=67;y<81;y+=3) box(23,y,50,1,'timber');
    window(28,62,11); window(57,62,12);
    box(42,60,12,22,'timber'); box(44,62,8,16,'shade');
    box(44,77,8,3,'sand'); box(39,82,18,3,'timber'); box(38,85,20,2,'soil');
    roof(17,26,63,36);
    pot(29,77); pot(61,76);
  }
  function shed() {
    box(86,48,34,18,'timber'); box(88,48,31,15,'sand');
    box(95,51,17,11,'shade'); box(91,63,25,2,'soil');
    box(84,32,39,16,'shade');
    for(let y=34;y<46;y+=2) box(85,y,37,1,'teal');
    box(84,46,39,3,'ink'); box(86,31,35,2,'glass');
  }
  function clinic() {
    box(136,52,102,33,'shade'); box(137,49,97,33,'cream');
    box(138,51,95,4,'white'); box(138,73,95,6,'glass');
    box(134,24,105,29,'shade'); box(136,24,101,24,'teal');
    box(138,26,97,19,'green'); box(139,26,96,3,'glass');
    for(let x=145;x<233;x+=7) box(x,30,1,15,'teal');
    box(134,46,105,4,'teal'); box(134,50,105,3,'ink');
    window(144,59,18); window(204,59,18);
    box(172,53,25,29,'shade'); box(173,55,23,5,'glass');
    box(175,61,8,15,'green'); box(185,61,8,15,'green');
    box(175,63,1,10,'glass'); box(185,63,1,10,'glass');
    box(181,69,1,3,'cream'); box(187,69,1,3,'cream');
    box(170,79,28,3,'teal'); box(168,82,32,2,'cream');
    box(177,32,15,13,'white');
    box(183,34,3,9,'red'); box(180,37,9,3,'red');
    pot(140,73); pot(220,73);
  }
  function motorcycle() {
    box(92,87,24,3,'shade');
    box(93,82,5,6,'ink'); box(109,81,5,6,'ink');
    box(94,84,3,2,'curb'); box(110,83,2,2,'curb');
    box(95,80,15,4,'tiles'); box(99,79,9,3,'red');
    box(96,78,8,2,'ink'); box(107,76,2,6,'ink');
    box(108,76,4,1,'curb'); box(108,78,3,2,'cream');
    box(99,83,8,2,'glass');
  }

  function background(choice, advanced) {
    box(0,0,240,144,'grass');
    for(let n=0;n<880;n++){
      const x = (n*97 + n*n*13) % 240, y = (n*29 + (n%19)*23) % 144;
      box(x,y,n%7===0 ? 3 : 1,1,n%3===0 ? 'leafLight' : 'leaf');
    }
    box(0,10,240,7,'leaf'); box(0,14,240,2,'tree');
    box(13,75,227,28,'soil'); box(33,82,39,18,'sand'); box(83,69,43,31,'sand');
    box(132,76,108,27,'curb');
    for(let y=87;y<103;y+=5){
      box(134,y,106,1,'sand');
      for(let x=135+(y%2)*4;x<239;x+=9) box(x,y+1,1,5,'sand');
    }
    box(0,102,240,31,'curb'); box(0,105,240,23,'road');
    box(0,104,240,1,'shade'); box(0,128,240,2,'shade');
    for(let x=3;x<239;x+=19) box(x,116,10,1,'line');
    for(let n=0;n<144;n++){
      const speck = Math.imul(n+1,0x9e3779b1);
      box((speck>>>4)%240,106+(speck>>>16)%22,n%5===0?2:1,1,n%2?'curb':'line');
    }
    for(let x=0;x<239;x+=8) box(x,101,5,1,'cream');
    box(122,14,5,56,'shade'); box(123,16,2,51,'soil');
    box(121,60,9,2,'shade'); box(125,64,8,3,'cream');
    house(); shed(); clinic();
    tree(0,14); tree(-9,47); tree(63,12); tree(119,17,.5);
    tree(215,3); tree(220,80,.5); tree(1,125); tree(222,125);
    for(let x=30;x<88;x+=12){
      box(x,137,8,1,'leaf'); box(x+2,138,3,1,'cream'); box(x+3,139,2,2,'tree');
    }
    if(choice!=='sell') motorcycle();
    else {
      box(94,87,18,2,'curb');
      box(108,86,4,1,'soil');
    }
    if(advanced) box(0,132,240,1,'line');
  }

  function marker(x,y,selected) {
    box(x-6,y-2,12,3,'shade');
    box(x-4,y-2,8,1,selected?'amber':'cream');
    box(x-6,y-4,1,3,selected?'amber':'cream');
    box(x+5,y-4,1,3,selected?'amber':'cream');
  }
  function person(actor) {
    const {x,y,direction,stride,braced} = actor;
    const frames = braced ? bracedPose : direction==='north' ? back : ['east','west'].includes(direction) ? side : front;
    box(x-5,y-1,10,2,'shade');
    frames.forEach((row,dy)=>[...row].forEach((cell,dx)=>{
      const color=heroColors[cell];
      if(!color) return;
      const px = !braced&&direction==='west' ? 11-dx : dx;
      const lift = dy===14 && stride!==0 && (dx<5)===(stride===1) ? 1 : 0;
      box(x-6+px,y-15+dy-lift,1,1,color);
    }));
  }
  return (actor, active, choice, advanced) => {
    background(choice,advanced);
    if(!choice) for(const [id,{x,y}] of Object.entries(stops)) marker(x,y+2,id===active);
    person(actor);
  };
}
