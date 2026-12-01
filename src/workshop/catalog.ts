export const stations = [
  {id:'identity',label:'Material identity challenges'}, {id:'copy',label:'Copy range challenges'},
  {id:'control',label:'Control signal challenges'}, {id:'construction',label:'Assembly challenges'},
  {id:'expression',label:'Expression challenges'}, {id:'verification',label:'Evidence challenges'}
] as const;
export type Station=typeof stations[number]['id'];
export function isStation(value:unknown): value is Station {return stations.some(s=>s.id===value);}
