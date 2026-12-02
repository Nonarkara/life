// Contemporary map references placed only in the region they depict.
// Names from Location Scout (oyasumi-gamedev), map data © OpenStreetMap contributors.
const plates = {
 yaowarat: {set:'soi', file:'soi', name:'Yaowarat Road, Bangkok'},
 ayutthaya: {set:'water', file:'water', name:'Ayutthaya Historical Park'},
 phuket: {set:'soi', file:'phuket', name:'Phuket Old Town'}
};
export function placeFor(set,regionId){
 const place=plates[regionId];
 return place?.set===set ? place : null;
}
