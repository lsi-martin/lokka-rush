// Shared driving limits for the local simulation and the room server.
export function inMap(x,z){
 const riverside=x< -270&&z>=245&&z<=547
 return x<=378&&x>=(riverside?-514:-300)&&z>=-390&&z<=(riverside?547:460)
}
