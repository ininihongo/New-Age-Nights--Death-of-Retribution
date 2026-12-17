// The recovery steps are a reference, not achievements. A player can finish
// the first-day checklist without deliberately getting hurt or dying.
export const TUTORIAL_RESPAWN=Object.freeze([
 {id:'respawn-downed',title:'At 0 HP: downed and rescue',reference:true,steps:[
  ['respawn-hit-zero','If injury, hunger, or thirst drops you to 0 HP, you are downed. You cannot get up on your own. The Bleeding out bar shows the time left. You have three real-time minutes for someone to stop the bleeding.'],
  ['respawn-stabilize','A trained Battlefield Medic can use a cloth bandage or wrapping to stop the bleeding and get you back up. The bandage keeps healing you as you move. A party companion can apply pressure without a spell. Sometimes a nearby citizen will stop to help. Applied pressure and the Heal spell stop the timer but leave you on the ground.'],
  ['respawn-bed','If you were stabilized but are still on the ground, your ally can give you food and drinking water, then carry you to an available bed and use Interact. Keep both Food and Water above 25 so you recover in bed. At full health, you can get up and keep playing the same character.'],
  ['respawn-age','Old age skips the downed state. You cannot be rescued, but you can continue as an eligible heir.']
 ]},
 {id:'respawn-soul',title:'Ghosts, vessels, and permadeath',reference:true,steps:[
  ['respawn-bleedout','If no one stabilizes you, your body dies and you become a ghost without a tether. You can move and possess an empty vessel, but you cannot talk, fight, block, or use skills.'],
  ['respawn-empty-vessel','Stand next to a living, empty vessel and use Interact (E on a keyboard). Stay still for the 10-second channel. You take over that vessel and its stats. You cannot possess an occupied body.'],
  ['respawn-tether','While alive, you can learn Possess Body from a scroll, equip a magic weapon, and ready the spell in your Spellbook. Casting it puts you in Ghost Mode as a white light, with your original body still channeling. As the white light, you can also move directly into an empty vessel.'],
  ['respawn-return','With a living, channeling body to tether you, there is no ghost countdown. Use Return to body in the Field Menu while it is still yours. A hit that interrupts the living body can pull you back; if the body dies or someone else takes it, you lose the tether.'],
  ['respawn-fade','Without a tether, you have 3 in-game days and nights to find a new vessel. If that time runs out, your soul fades permanently. Continue as a living heir if one is available, or start a fresh character in the same realm after a bleed-out or spirit fade. Your old hero does not respawn.']
 ]},
 {id:'respawn-family',title:'Living characters and heirs',reference:true,steps:[
  ['respawn-living-copy','Living characters lists saved copies of living heroes in this browser. Use In-game menu → Save → Save living copy while upright and alive. Choose the copy from Living characters when creating a realm or joining by invite. A copy is not a way to revive a fallen life.'],
  ['respawn-realms','Returning to the same hosted realm uses its latest saved hero, not an older copy. To move to another browser, use Download living copy, then Import a living character file on the character screen. Land, deeds, and world progress stay in the original realm.'],
  ['respawn-heirs','Family tree shows your family and which living descendants can inherit. After bleeding out, choose Continue as an heir from the Field Menu if eligible, even before the ghost timer expires. If you have already fallen, select an available heir on the fallen screen. Your heir inherits the estate and continues in the same realm. A fresh character starts over without that inheritance.']
 ]},
 {id:'respawn-prepare',title:'Prepare while you’re alive',steps:[
  ['view-family-tree','Open Field Menu (☰) → Family tree to see your lineage and any eligible heirs.'],
  ['save-living-copy','Open In-game menu → Save and choose Save living copy. This saves a character copy in this browser, separate from your realm save.']
 ]}
]);
