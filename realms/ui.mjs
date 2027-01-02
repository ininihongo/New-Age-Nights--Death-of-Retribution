import {mediaRecipes} from './spell-media.mjs';
import {BOATS,boatSpec,boatContains,actorBoat} from './boats.mjs';
import {realmTavernRoomView,realmPerspectiveView,blocked,realmAreaSearchView,realmArcheryDrawProfile} from './sim.mjs';
import {perspectiveModes,nextLearnedPerspective,perspectiveName,perspectiveOptions,perspectiveConversation,createPerspectiveHUD} from './perspective-ui.mjs';
import {realmAdventureView} from './sim.mjs';
import {foliageVisible} from './resource-art.mjs';
import {realmGridFlankView} from './sim.mjs';
import {realmSecretDoorKnown} from './sim.mjs';
import {learnedSubclassAbility as learnedInspectAbility} from './subclass-runtime.mjs';
import {realmBladeOilState} from './sim.mjs';
import {realmSubclassTrapView} from './sim.mjs';
import {realmCarriedSalveCount,realmCarriedPotionCount,realmHeldVolatileOrb,realmHasLiveOrb,realmHasPinJam,realmMailbagQuick} from './sim.mjs';
import {wayfarerLotHexes} from './wayfarer-claims.mjs';
import {cemeteryScene} from './sim.mjs';
import {realmJailCellView} from './sim.mjs';
import {isFoodItem,isEdibleFood,migrateLegacyRealmFood} from './food-items.mjs';
import {LIVESTOCK,livestockHandItem,livestockFeedItem,heldAnimalItem,heldAnimalItems,livestockAnimals,livestockAnimal,livestockShelter,livestockTrough,livestockSymptoms,TROUGH_CAP} from './husbandry.mjs';
import {nearbyConstructionBlockers,realmPropertyHex,hostileSettlementCivic,canUpgradeRealmBuilding,realmFarmPanel,setRealmFreePlay} from './sim.mjs';
import {packInventoryGrid,inventoryItemFootprint} from './inventory-grid.mjs';
import {settlementLedgerView} from './settlement-ledger.mjs';
import {installInterfaceFeedback} from './interface-feedback.mjs';
import {createSpectatorTour} from './spectator.mjs';
import {detachSpectatorSeat,tickSpectatorRealm,nextSpectatorTown,spectatorResident} from './sim.mjs';
import {createPanelMemory,panelMemoryKey} from './panel-memory.mjs';
import {enableResidentWellbeing,residentScheduleView} from './sim.mjs';
import {enableTownShifts,canLaborTownSite,realmTownWorkView,realmTownWorkTarget,realmTownJobOptions,realmBusinessJobOffers,realmBusinessManagementView} from './sim.mjs';
import {constructionLotHexes} from './construction-footprint.mjs';
import {installPlayerStallPanel} from './player-stall-ui.mjs';
import {enablePlayerStalls,realmPlayerStallView} from './sim.mjs';
import {enableNomadCompanionOrders,enableCaptainTents,enableCivicDefense,enableNomadLifecycle,enableSharedFootPace,enableSharedNomadTribes,realmNomadOrderView,realmNomadOrderTarget} from './sim.mjs';
import {enableSoilHydrology,soilMoistureText,soilHealthAt,soilWaterlogged} from './soil-moisture.mjs';
import {enableRoomArchitecture,structureRadius} from './sim.mjs';
import {enableWildwoodResources,withBuildingQueries} from './world.mjs';
import {standingTimber,rootedTimber,fallenTimber,timberKind} from './wildwood.mjs';
import {workedRoadHex} from './worked-road.mjs';
import {mountObjectStudio,objectStudioMarkup,previewButton,drawInventoryPortrait,drawRemainsPortrait,mountInventoryPopups} from './object-studio.mjs';
import {CARRY_PACKS} from './carry-packs.mjs';
import {itemMass as studioItemMass,formatMass as studioFormatMass} from './item-mass.mjs';
import {createObjectContacts,resourceContactGrace} from './object-contact.mjs';
import {constructionLotContains,constructionLotRadius} from './construction-footprint.mjs';
import {realmMagicAcademyView} from './sim.mjs';
import {installElementalUI,elementalBookAction,elementalLegacyBookAction} from './elemental-ui.mjs';
import {installSpellMediaUI} from './spell-media-ui.mjs';
import {realmElementalView,realmElementalChannelVisual,isElementalEquipmentAction} from './sim.mjs';
import {realmDeathLog,realmDeathReason,realmActionChannel,realmChannelBlocksMotion,realmChannelActionAttempt,realmBandageChoices,realmCanBandageOther} from './sim.mjs';
import {BANDAGES} from './rules.mjs';
import {bandageHealing,bandagesInstant} from './special-tree.mjs';
import {gearEquippedItem,realmWeaponMountOptions} from './gear.mjs';
import {FORT_PROJECTS,fortStair} from './fortifications.mjs';
import {formatMass} from './item-mass.mjs';
import {inspectFortConstruction,fortConstructionMaterials} from './sim.mjs';
import {fineWaterCell,fineWaterGatherable,syncFineWaterPatch} from './fine-water.mjs';
import {excavationLayer,excavationNeighbor,excavationLevel,excavationSolid,excavationWaterLevel,fineColumnHeight,fineTerrainMaterial} from './world.mjs';
import {drawSightEye,sightLabel,sampleSightStatus} from './sight-fades.mjs';
import {enableHexTerritory,territoryAt,territoryCount} from './territory.mjs';
import {hexKey,hexCenter,hexCorners,hexesOverRect,streamingHex,terrainHex,TERRAIN_HEX_RADIUS} from './hex-grid.mjs';
import {enableMarketEconomy} from './market-pricing.mjs';
import {realmCaravanQuote} from './sim.mjs';
import {buildingLevelQuote,enableLaborOnlyClaimFlags,isLaborOnlyClaimFlag,realmBuildingMaterials,realmBuildingPlacementQuote,realmResearchView,realmWizardVendorView,realmResearchTitle,realmHousingBlueprint,enableSettlementResearch} from './sim.mjs';
import {enableBuildingLevels,buildingLevel,buildingWorkRate,buildingWorkerLimit,buildingHealthLimit,buildingStaffCount,buildingHasVacancy,workplaceStaffing,MAX_BUILDING_LEVEL,enableExpandedStorage} from './building-levels.mjs';
import {enableRealmSouls,realmIsSoul} from './sim.mjs';
import {livingId,newLivingId,isLiving,livingEnded,heroName,livingProfile,livingCopy,createLivingRoster} from './living-heroes.mjs';
import {restoreLivingHero,realmAge as livingRealmAge,enableCharacterFoundations,enableEarnedRealmGear,enableSettlementAudiences,realmVitalCaps,enableRealmHands,enableStarterTorch,enableMinimalStarterKit,enableTraderCaravans,realmHandStatus,realmHandUse,realmHandPresentation,snowHandAvailable,realmTwoHanded,realmCraftInventory} from './sim.mjs';
import {enableWarPlanning,realmWarControls,realmWarPostView,realmWarCommandSpeech,realmWarSpeechView,realmLivestockCommandSpeech} from './sim.mjs';
import {createBattlePlanUI} from './battle-plan-ui.mjs';
import {warPostPanel,warPostNoteMarkup,warPostCaptainMarkup,installWarPostUI} from './war-post-ui.mjs';
import {warNearestGate,WAR_SIEGE_KITS,warGateMaterials} from './war-camp.mjs';
import {armoryStockItem} from './armory.mjs';
import {realmArmoryStatus,enableRealmArmory,enableRealmSight,enableRealmWorkPacing,realmCanSee,realmShowsStructure,realmSightStatus,realmSneaking,realmSneakVisible,realmRescueOptions,canStartFreshAfterBleedout,realmGrappleHookView,realmLanternBeaconView,realmFoldConsentView,realmRedrawConsentView,realmRedrawRecordView,realmMarginStorageView} from './sim.mjs';
import {childcareOptions,babysitterOptions} from './sim.mjs';
import {FURNITURE_ITEMS,PORTABLE_LIGHTS,architectureOutline,architectureDoorless,furniturePreview,lightingItem,furnitureSolidParts,furnitureContains} from './architecture.mjs';
import {canFurnishRoom,inspectFurniturePlacement,listFurniture,canPackFurniture,furnitureUseOptions,outdoorFurnitureView,npcYardFixture,npcYardFixtures,canPackBodyCart,roomBounds,inRoom,inspectTeardown,teardownAt} from './sim.mjs';
import {createFootSplashes} from './foot-splash.mjs';
import {createFootstepOverlay,recentFootsteps,FOOTSTEP_LIFE} from './footsteps.mjs';
import {enableRealmHearing,realmListeningRadius,realmHeardFootsteps,realmActorDeaf} from './sim.mjs';
import {renderSpecialTree,specialZoom,specialElementPending,baseTrainingNode} from './special-panel.mjs';
import {realmSubclassGraftView} from './sim.mjs';
import {proceduralNode,proceduralClassUnlocked,proceduralMediumSkills,PROCEDURAL_STATS} from './procedural-special.mjs';
import {equippedSpecial,naturalTalents,specialNode,specialDescription} from './special-tree.mjs';
import {civicRankLevel,isCivicCaptain} from './civic-ranks.mjs';
import {enableRoyalRealms,enableCargoMass,PLAYER_CARGO,realmCartCapacity,realmStoreCapacity,enableCarryPacks,realmCargoBreakdown,inventoryTransferItem,realmPackView,realmPackPose,realmInventoryGrid,packCarryCapacity,cargoWeight,granaryStockUnits,playerCargo} from './sim.mjs';
import {canReachWell,wellWaterStatus,propertyClaimStatus,realmHostClaimAt,claimedWorkplacesFor,canManagePropertyStaff,canEnterCivicWorkshop,civicCartCargo,realmBusinessPurchase,ownsPurchasedBusiness} from './sim.mjs';
import {archiveSoloFall,exportSoloFall} from './dynasty-saves.mjs';
import {installReleaseNotices} from './release-notices.mjs';
import {mountSoloToolGate} from './solo-tools.mjs';
import {createRealmHover,createRealmInspection} from './hover-card.mjs';
import {realmControlCard,realmWorldCard,realmHexWaterReadout} from './field-guide.mjs';
import {factionVisuals,playerFactionStyle,playerFactionKey,cleanFactionName,cleanFactionColor} from './factions.mjs';
import {SPEECH_LIMIT,REALM_VOICES,realmVoice,cleanRealmSpeech,createRealmSpeechStore,createRealmSpeechOverlay,createRealmHearingLog,createRealmTalkFeed,createRealmThoughts,realmEnvironmentThought,quietRealmFeedback} from './speech.mjs';
import {metersHTML} from './hud-ui.mjs';
import {availableSkills,skillHotbars,MAX_SKILL_HOTBARS,hotbarWeapon,HOTBAR_WEAPON_COOLDOWN} from './reinforced-skills.mjs';
import {renderSubclassSpellbook,cycleSubclassSlot,subclassReadyView} from './subclass-spellbook.mjs';
import {renderSkillCollection,installSkillHotbars,shiftSkillSlot} from './skill-hotbars.mjs';
import {distanceFog,fogShown} from './distance-fog.mjs';
import {attachTouchControls,touchFacingBearing,touchTravelBearing,bindRealmBlockButton} from './touch.mjs';
import {createScreenshotControl} from './screenshot.mjs';
import {advisorWalkthrough,warAdvisorWalkthrough,mountFirstDayTutorial,tutorialActionSteps,tutorialObservationSteps,TUTORIAL_KEY} from './tutorial.mjs';
import {PAD,createRealmGamepad,createRealmPadMenus} from './gamepad.mjs';
import {installLayoutEditor,isCompactHudSheet} from './layout-editor.mjs';
import {installHudDock,directHudInput} from './hud-dock.mjs';
import {createRealmWindows} from './realm-windows.mjs';
import {socialPane,inviteHudMarkup} from './social-ui.mjs';
import {realmIncomingInvitations,realmNpcInviteKind,realmSocialView,canSpeakToCitizen} from './sim.mjs';
import {createImpactAudio,createImpactReader,impactSettings} from './impact-audio.mjs';
import {TAVERN_MENU,tavernStaffRole,tavernPrice,civicRetailPrice,civicSmithPrice,civicStallQuantity,CIVIC_POLICY_FIELDS,civicTownPolicy,civicTaxBalance,civicTaxForBuilding} from './civic-economy.mjs';
import {canManageCivicTown} from './sim.mjs';
import {realmCivicHomeAdvice} from './sim.mjs';
import {townMarketStock,farmGoodsReceipt} from './shop.mjs';
import {industryPane} from './industry-ui.mjs';
import {enableStationCrafting,industryStation,INDUSTRY_FOOD,REALM_FORAGE} from './industry.mjs';
import {enableFineSnow} from './fine-water.mjs';
import {fineSnowSurface,FINE_SNOW_VOXEL} from './world.mjs';
import {enableOceanCycle,enableFullerWater,enableDoubledWater} from './hydrology.mjs';
import {renderRealmShop,installRealmShop,renderCaravanOrder,installCaravanOrder} from './shop-ui.mjs';
import {renderRealmForge,renderRealmWorkshopParts} from './gear-ui.mjs';
import {canOpenRequisition,commissionSummary,quoteRealmRequisition,realmRequisitionRecipe,describeRequisitionBag,describeRequisitionTime,realmRequisitionCatalog,REQUISITION_ITEM_LIMIT} from './requisition.mjs';
import {renderRpgPack,renderRpgCraft,renderRpgBuild,paintCatalogPreviews,renderPaperDoll,renderInventoryGrid,renderInventoryAccessory,portableLightMenu,mountInventoryDrag,renderRpgDossier,rpgTabs,rpgButton,rpgQuantity,rpgGlyph,rpgByName,rpgCategories} from './rpg-menu.mjs';
import {realmSoulRoster,recordSoulSave,realmSoulAdmin} from './sim.mjs';
import {partyPanel,readPartyInvite,developerGameplayPanel} from './party-ui.mjs';
import {devCharacterState,applyDevCharacter,devCampaignState,applyDevCampaign} from './sim.mjs';
import {devWorldState,applyDevWorld} from './world.mjs';
import {ASHEN_REPOSITORY} from './radio.mjs';
import {hubQuestOffers,validateHubQuests} from './campaign.mjs';
import {woodlandResourceAt,resourceForInstance,resourceNodesAt,resourceInstanceId,enableBountifulResources,REALM_BIOMES,REALM_FLORA,realmBiomeAt,SIDE,DAY,CURRENT_REALM_GEN,realmCalendarTime,enableWorldCalendar,realmCalendarDate,realmClimate,terrain,chunkAt,sitesFor,nearSites,waterTile,nodeAt,resourceNodeAt,resourcePositionAt,cellKey,distance,placementWallRun,roadAt,roadTier,STREET_WIDTH,groundHeight,REALM_OPTIONS,realmOption,setRealmOptions,realmCost,enableHigherConstructionCosts,waterAt,waterHarvestInfo,looseWaterAt,voxelType,surfaceAt} from './world.mjs';
import {STATS,GEAR,WEAPONS,REALM_SPELLS,BUILD,structureLabor,JOBS,MILITARY,HOUSING,realmHousingTier,realmHousingStudy,COMMODITIES,display} from './rules.mjs';
import {sealRealmTalents,sealRealmAppearances,realmHeirs,familyOptions,familyEligibleBed,sharedHeroHome,familyTree,realmAge,heirCareerOptions,enableDynasty,residentFavor,npcQuestDetails,residentPartyReadiness,residentGiftReadyAt,RESIDENT_GIFT_ITEMS,canUseBed,canBuildSite,canBuildProperty,canInteractProperty,canManageFactionJobs,canUseFactionService,canOpenFactionDoor,canTakeDrop,realmModularDropView,canReachCorpse,corpseOnGround,corpseOnActor,bodyCartViews,canReachBodyCart,ownsProperty,createRealm,advanceRestingRealm,applyRealm,usesConstruction,roadSectionMaterials,REALM_PLAY_RATE,reveal,explored,isNight,buildingsOf,predictRealmGoal,replayRealmMotion,stopRealmStride,enableDirector,enableHostileFrontier,enableGoblinBands,enableSteadyWater,enableRetribution,workSite,heroBed,enableLivingFrontier,enableSlowerClock,roomAt,doorPoint,houseSpec,houseLevel,matchingHouseFloor,realmEditStock,realmCustomEvent,applyRealmCreationOptions,realmTradePrice,realmCommissionSeconds,previewCombatCue,combatIsHot,alertRealmSpeech,setRealmFacing,inspectStructurePlacement,inspectRoadTile,inspectRoadStart,inspectRoadPlacement,industryEarthMaterial} from './sim.mjs';
import {battlePlanSpeechOrder} from './battle-plan.mjs';
import {RTS_SPOKEN_MENU} from './rts.mjs';
import {installRtsCommand} from './rts-command-ui.mjs';
import {mountRtsOverview} from './rts-overview.mjs';
import {PARTY_PING_MS,partyPingPoint,createPartyPingStore,partyPingPose,drawPartyPing} from './party-ping.mjs';
import {drawRealm,primeClassicMap,drawFurnitureGhost,downedCountdown,classicResourceContact,classicRoofPassesThrough,CLASSIC_RESOURCE_ROWS} from './render.mjs';
import {furnitureFloorHeight,furnitureRayDepth,pointedFurnitureSurface} from './furniture-camera.mjs';
import {createRealm3d,realmVisualHeight,drawHeroPreview} from './render3d.mjs';
import {createCharacterCreator} from './character-create.mjs';
import {characterOriginFields,createOriginPicker} from './origin-picker.mjs';
import {applyRealmOrigin,realmHostMovePlayer} from './sim.mjs';
import {excavationRay,fineSnowRayContact,reliefContactRay,reliefVertical,reliefHeight,reliefProject,reliefUnproject,screenShift3d,keyboardWorldAxes,pointerWorldAim,reliefCenter,reliefDiamond,perspectiveAxes} from './terrain3d.mjs';
import {createDisplay} from './display.mjs';
import {realmMotionVector,realmTravelOffset,realmTravelFrame,motionBuffer,createRealmTransport,realmPeerDelay,realmActorAtPair,realmActorSamples,createRealmPlayback,createCombatPresentation,sampleRealmGait,createSoloResidentPlayback} from './motion.mjs';
const $=id=>document.getElementById(id),canvas=$('map'),ctx=canvas.getContext('2d',{alpha:true});
const sightIndicator=$('sightIndicator'),sightText=$('sightIndicatorText'),sightArt=$('sightIndicatorArt'),sightInk=sightArt.getContext('2d');
canvas.setAttribute('aria-label','Explorable map. WASD moves. Left-click selects. Hold left mouse on a resource to gather. Hold Space to attack repeatedly. Right-click cancels a placement; otherwise hold it to block. Escape opens the In-game menu when nothing else needs it. E opens doors or talks. Middle-drag pans. Use arrow keys to zoom.');
const landscape3d=createRealm3d(canvas),characterCreator=createCharacterCreator({drawPreview:drawHeroPreview});
const originPicker=createOriginPicker(),modernHostedOrigins=document.documentElement.dataset.characterOrigins==='true';
let originFlowBusy=false,spectator=null;
const OFFLINE=document.documentElement.dataset.edition==='local', SELF=document.documentElement.dataset.edition==='self-hosted';
const scripted=()=>true;
const KEY='ember-realms-v1',LIVE='ember-realms-live-v1',ARCHIVE=LIVE+'-archive',OPTIONS_KEY=KEY+'-next-options';
const seed=()=>crypto.getRandomValues(new Uint32Array(1))[0];
const previewSeat=document.documentElement.dataset.previewStorage;
const storagePrefix=SELF&&/^ashen_preview_[a-f0-9]{16}$/.test(previewSeat??'')?previewSeat+':':
 OFFLINE&&document.documentElement.dataset.release==='shorelines-preview'?'nan-shorelines-preview:':
 OFFLINE&&document.documentElement.dataset.release==='browser-preview'?'nan-browser-preview:':
 OFFLINE&&document.documentElement.dataset.release==='living-frontier'?'nan-living-frontier:':'';
const storageKey=k=>storagePrefix+k;
const screenSettings=createDisplay(document.documentElement,canvas.parentElement,canvas,ctx,storageKey);
const get=k=>{try{return JSON.parse(localStorage.getItem(storageKey(k)));}catch{return null;}};
const put=(k,v)=>{try{localStorage.setItem(storageKey(k),JSON.stringify(v));return true;}catch{return false;}};
const roster=createLivingRoster({read:()=>get('living-heroes-v1'),write:v=>put('living-heroes-v1',v)});
let livingSeat=null,savingLiving=false,nextLivingCheck=0;
const livingLabel=(p,origin)=> (heroName(p.name)||'Wayfarer')+' · '+origin;
const importLiving=raw=>{
 const c=livingCopy(raw);if(!c)return null;
 const older=roster.find(c.id,c.life);
 if(older?.at>c.at)return older;
 return roster.remember(c)?c:null;
};
const pickLiving=(kind,trigger,extra=[],originLabel='')=>characterCreator.choose({kind,trigger,living:[...extra,...roster.list()],onImport:importLiving,withName:kind!=='guest',originLabel});
async function chooseOriginHero(kind,trigger,{available=kind==='solo',nearInviter=false,extra=[],plain=false}={}){
 if(originFlowBusy||characterCreator.open)return null;
 originFlowBusy=true;
 try{
  let selection=null;
  do{
   if(available){selection=await originPicker.choose({kind,trigger,nearInviter,prior:selection});if(!selection)return null;}
   const choice=plain?await characterCreator.choose({kind,trigger,originLabel:selection?.title}):
    await pickLiving(kind,trigger,extra,selection?.title);
   if(choice)return {choice,selection};
  }while(available);
  return null;
 }finally{originFlowBusy=false;}
}
function markLostHero(p){
 if(!p)return;
 if(livingEnded(p))roster.bury(p.livingId,p.life??0);
}
function downloadLiving(c){
 const blob=new Blob([JSON.stringify(c)],{type:'application/json'}),url=URL.createObjectURL(blob);
 const a=document.createElement('a');a.href=url;a.download='New Age Nights - Living Character.json';a.click();
 setTimeout(()=>URL.revokeObjectURL(url),3000);
}
async function saveLiving(download=false,quiet=false,showStatus=false){
 if(!mode||savingLiving)return;
 const pane=showStatus?dialogContext:null;
 const report=(line,error=false)=>{if(!quiet)hint(line);if(pane&&dialogContext===pane){pane.line=line;pane.error=error;}};
 let savedAt=Date.now();const p=me();if(!isLiving(p)){markLostHero(p);report('Only a living, upright character can be copied.',true);return;}
 savingLiving=true;
 try{
  let room=null,ticket=null,profile,id,life;
  if(mode==='solo'){
   p.livingId??=newLivingId();id=p.livingId;life=p.life??0;profile=livingProfile({...p,age:livingRealmAge(s,p)});if(profile){recordSoulSave(s,p,savedAt);put(KEY,s);}
  }else{
   const old=roster.find(p.livingId,p.life??0);
   const result=await request(guestRoom?{action:'livingSave',room:guestRoom,replaceTicket:!old?.tickets?.[guestRoom]}:{action:'livingSave',key});
   if(!result.ok)throw Error(result.error);
   ({profile,id,life,room,ticket}=result);savedAt=result.savedAt??savedAt;p.livingId=id;if(guestRoom)livingSeat=me().soulSeatId??livingSeat??id;
  }
  const c={schema:1,id,life,profile,label:livingLabel(profile,mode==='solo'?'Solo':'Hosted'),at:savedAt,tickets:ticket?{[room]:ticket}:{},visited:room?[room]:[]};
  if(!roster.remember(c))throw Error('The browser could not save this living copy.');
  if(download)downloadLiving(roster.find(id,life));
  else if(showStatus&&dialogContext===pane)firstDay.mark('save-living-copy');
  report(download?'Private copy downloaded. Keep it like a password.':'Living copy saved to this browser.');
 }catch(e){report(e.message||'Could not save a living copy.',true);}
 finally{savingLiving=false;}
}
function inspectLiving(now){
 if(!mode||now<nextLivingCheck)return;nextLivingCheck=now+2000;markLostHero(me());
}
import {furnitureFixtureState,visiblePortableLight} from './sim.mjs';
const AUDIO_PREF=KEY+'-audio';
const impacts=createImpactReader(),impactAudio=createImpactAudio();
let audioPref=impactSettings(get(AUDIO_PREF)),contactUntil=0,contactTone=null,animalAudioAt=0,animalAudioSerial=0;
impactAudio.settings(audioPref);
for(const kind of ['pointerdown','keydown'])window.addEventListener(kind,e=>{if(e.isTrusted)impactAudio.unlock();},{capture:true,passive:true});
let ambienceAt=0,ambienceActive=false,realmAudioContact=-Infinity;
const ambientOffsets=[[0,0],[2,0],[-2,0],[0,2],[0,-2],[3,3],[3,-3],[-3,3],[-3,-3]];
const stopRealmAmbience=()=>{
 ambienceAt=0;
 if(ambienceActive){ambienceActive=false;impactAudio.ambience?.({});}
};
function realmAudioPlaying(now){
 return !!mode&&!realmActorDeaf(s,me())&&!document.hidden&&!audioPref.muted&&audioPref.volume>0&&
  document.body.dataset.spectating!=='true'&&!quickOpen()&&
  !['inGame','sound','display','gameOptions','connections','saves','fallen'].includes(dialogContext?.which)&&
  (mode!=='live'||navigator.onLine!==false&&now-realmAudioContact<5500);
}
function updateRealmAmbience(now){
 if(!impactAudio.ambience)return;
 if(!realmAudioPlaying(now)){stopRealmAmbience();return;}
 if(now<ambienceAt)return;ambienceAt=now+650;
 const eye=me();if(!eye||eye.ghost||realmIsSoul(eye)){stopRealmAmbience();return;}
 const climate=realmClimate(s),indoors=!!eye.inside,room=indoors?s.buildings[eye.inside]:null;
 const beds={windBed:Math.min(.64,.10+climate.wind*.6)*(indoors?.09:1),
  rainBed:Math.min(.74,climate.rain*1.5)*(indoors?.30:1),
  fireBed:visiblePortableLight(s,eye)?.kind==='torch'?.14:0,forestBed:0,riverBed:0,oceanBed:0};
 if(room){
  for(const prop of listFurniture(s,room,houseLevel(eye))){
   if(!['fire','fireplace','hearth','campfire','brazier','torch','sconce','wallTorch'].includes(prop.kind)||
      !(furnitureFixtureState(s,room,prop.id)?.litUntil>s.time))continue;
   beds.fireBed=Math.max(beds.fireBed,.47*Math.max(0,1-distance(eye,prop)/6));
  }
 }else if(!indoors&&!houseLevel(eye)&&!Number.isFinite(eye.excavationZ)){
  const x=Math.floor(eye.x),y=Math.floor(eye.y);
  for(const [dx,dy] of ambientOffsets){
   const u=x+dx,v=y+dy;
   if(!explored(eye,u+.5,v+.5))continue;
   const ground=terrain(s,u,v),amount=1-Math.hypot(dx,dy)/6;
   if(ground==='forest')beds.forestBed=Math.max(beds.forestBed,.29*amount);
   if(ground==='river')beds.riverBed=Math.max(beds.riverBed,.51*amount);
   if(ground==='ocean')beds.oceanBed=Math.max(beds.oceanBed,.58*amount);
  }
 }
 ambienceActive=true;impactAudio.ambience(beds);
}
document.addEventListener('visibilitychange',()=>{if(document.hidden)stopRealmAmbience();});
window.addEventListener('offline',()=>{if(mode==='live')stopRealmAmbience();});
window.addEventListener('pagehide',stopRealmAmbience);
function soundRealmAction(a,res){
 const kind=a.action==='eat'?(['water','beer','herbalTea','berryJuice'].includes(a.item)?'drink':'eat'):
  a.action==='drink'?'drink':
  ['equip','gearEquip','gearUnequip','handEquip','weaponReady','backWeapon'].includes(a.action)||
  a.action==='equipmentDrag'&&a.target?.slot||a.action==='carryPack'&&['equip','unequip'].includes(a.mode)?'equip':
  ['furnitureCraft','gearPart','gearAssemble','craft','shieldCraft'].includes(a.action)||a.action==='carryPack'&&a.mode==='craft'?'paperPlans':
  ['build','furniturePlace','road','marketZone'].includes(a.action)?'paperConfirm':a.action==='shopCheckout'?'trade':null;
 if(kind&&res.ok&&(!mode||!realmActorDeaf(s,me())||kind.startsWith('paper')))impactAudio.play(kind,.66);
}
const VIEW_PREF=KEY+'-view-style';
let viewStyle=get(VIEW_PREF)==='flat'?'flat':'relief',drawingRelief=false;
const FOG_PREF=KEY+'-distance-fog';
const chooseFog=value=>['off','standard','low'].includes(value)?value:'standard';
let fogPreference=chooseFog(get(FOG_PREF));

const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const list=(obj={})=>Object.entries(obj).filter(([,v])=>v>0);
const showQty=(obj={})=>list(obj).map(([k,v])=>v+' '+display(k)).join(' · ')||'None';
const grade=n=>['','Plain','Fine','Superior','Masterwork','Legendary'][n??1]??'Plain';

function renderFarmManagement(data){
 if(!data?.sites?.length)return '<p class="dim">Stand near your fitted shelter in a settlement where you manage jobs to register or manage a farm.</p>';
 const names={keeper:'Livestock keeper',herder:'Herder'};
 return data.sites.map(f=>{
  const cmd=(label,op,good,more={})=>button(label,{act:'livestockAction',op,id:f.id,...(good?{good}:{}),...more});
  if(!f.registered)return s.buildings[f.id]?.type==='farmstead'?'<section><h3>'+esc(f.label)+'</h3>'+cmd('Register this Farmstead','farmRegister')+'</section>':'';
  const selector=(noun,choices,selected,op,good)=>{
   if(!choices.length)return '<p class="dim">No eligible '+esc(noun.toLowerCase())+' nearby.</p>';
   return '<div class="commands" data-farm-control><label>'+esc(noun)+' <select aria-label="'+esc(noun)+'">'+
    choices.map(c=>'<option value="'+esc(c.id)+'"'+(selected===c.id?' selected':'')+'>'+esc(c.name)+'</option>').join('')+
    '</select></label>'+cmd(op==='farmAssign'?'Assign':'Link',op,good,{select:'yes'})+'</div>';
  };
  const work=Object.keys(names).map(role=>{
   const w=f[role];
   return '<h4>'+esc(names[role])+'</h4>'+
    (w?'<p>'+esc(w.name)+' · '+esc(w.onDuty?'On shift':'Off shift')+(w.reason?' · '+esc(w.reason):'')+'</p><div class="commands">'+
     (w.job?cmd('Cancel current job','farmCancel',role):'')+cmd('Release worker','farmRemoveWorker',role)+'</div>':
     selector('Available resident for '+names[role],f.workers,null,'farmAssign',role));
  }).join('');
  const trough=f.levels?'Food '+f.levels.food+'/20 · Water '+f.levels.water+'/20':'Not linked';
  const stock=f.supply?'Unreserved food '+f.supply.food+' · water '+f.supply.water:'Not linked';
  return '<section><h3>'+esc(f.label)+' farm</h3><p>Livestock: '+f.herd+(f.needs?' · '+f.needs+' need food or water':'')+
   (f.unwell?' / '+f.unwell+' show signs of ill health':'')+(f.strays?' / '+f.strays+' need retrieval':'')+
   ' · Nest eggs: '+f.nest+'</p><p>Trough: '+esc(trough)+'</p><p>Storehouse: '+esc(stock)+'</p>'+
   (f.nest>0?'<p class="dim">Stand by the nest inside and use Interact to gather eggs.</p>':'')+
   selector('Settlement storehouse',f.stores,f.store,'farmStore')+
   ((f.granaries?.length||f.granary)?selector('Granary for feed (optional)',[{id:'none',name:'No granary'},...(f.granaries??[])],f.granary??'none','farmGranary'):'')+
   selector('Outdoor livestock trough',f.troughs,f.trough,'farmTrough')+work+
   '<h4>Pastures</h4><p>Use your current spot to mark a nearby direction for the herder.'+
   (f.activePasture?' Current: '+esc(f.activePasture)+'.':'')+(f.queued?' Queued: '+esc(f.queued)+'.':'')+
   '</p>'+Object.entries(f.forage??{}).map(([k,status])=>'<p>Pasture '+esc(k)+': '+status.biomass+'/'+status.capacity+' grass; '+status.suitability+'% seasonal suitability'+(status.accessible>0?'':' / Use stored feed or rotate the herd')+'</p>').join('')+
   '<h4>Breeding</h4><p>Policy: '+esc(f.breedingPolicy??'open')+'</p><div class="commands">'+
   [['Open pairing','open'],['Only matched pairs','paired'],['Pause new breeding','closed']].map(([label,key])=>cmd(label,'farmBreeding',key)).join('')+
   '</div><div class="commands">'+['A','B'].map(q=>cmd('Mark '+q+' at my feet','farmSetPasture',q)+
   (f.pastures.includes(q)?cmd('Move herd to '+q,'farmDrive',q):'')).join('')+'</div></section>';
 }).join('');
}

const button=(text,data={})=>'<button '+Object.entries(data).map(([k,v])=>'data-'+k+'="'+esc(v)+'"').join(' ')+'>'+esc(text)+'</button>';
const nice=n=>Number(n.toFixed(1));
let s=createRealm(seed(),CURRENT_REALM_GEN),role=2,mode=null,key=null,invite=null,active=[],busy=false,renderAt=-Infinity,lastHud=0,lastSave=0;
let serverWork={},replyTransfer=0,replyDecode=0;
let fps=60,frameMs=0,maxFrameMs=0,simMs=0,maxSimMs=0,rtt=0,walkFrames=0,walkMoved=0,walkPeak=0;
const footSplashes=createFootSplashes(),audibleOverlay=createFootstepOverlay();
let heardFootsteps=[],heardFootstepsAt=-Infinity,deafAudioCutoff=-Infinity;
const playedFootsteps=new Map();
function footstepSound(eye,x,y){
 if(eye.inside)return 'footstepWood';
 const kind=terrain(s,Math.floor(x),Math.floor(y));
 if(waterTile(kind))return 'water';
 if(kind==='swamp'||kind==='mud')return 'footstepMud';
 if(kind==='rock'||kind==='mountain'||kind==='stone')return 'footstepStone';
 if(kind==='forest'||kind==='grass')return 'footstepForest';
 return 'footstepBoot';
}
function playHeardFootsteps(now,eye,radius){
 if(!realmAudioPlaying(now*1000))return;
 const play=(id,at,x,y,power)=>{
  if(playedFootsteps.size>=96)playedFootsteps.delete(playedFootsteps.keys().next().value);
  playedFootsteps.set(id,at);
  const bearing=Math.atan2(eye.aimY??0,eye.aimX??1),dx=x-eye.x,dy=y-eye.y;
  const kind=explored(me(),x,y)?footstepSound(eye,x,y):'footstepBoot';
  impactAudio.play(kind,power*(kind==='water'?.55:1),(dx*Math.sin(bearing)-dy*Math.cos(bearing))/Math.max(1,radius));
 };
 for(const q of recentFootsteps(me(),s.time,eye.inside??null,houseLevel(eye))){
  const id='own:'+q[2]+':'+q[3];
  if(q[2]>deafAudioCutoff&&!playedFootsteps.has(id))play(id,q[2],q[0],q[1],Math.min(.25,q[5]*.22));
 }
 let fresh=0;
 for(const q of heardFootsteps){
  if(q.at<=deafAudioCutoff||playedFootsteps.has(q.id)||s.time-q.at>=FOOTSTEP_LIFE||q.at-s.time>.03||
     Math.hypot(q.x-eye.x,q.y-eye.y)>radius+.8)continue;
  play(q.id,q.at,q.x,q.y,Math.min(.31,q.power*.34));
  if(++fresh>=3)break;
 }
}
function resetFootstepOverlay(){heardFootsteps=[];heardFootstepsAt=-Infinity;deafAudioCutoff=-Infinity;playedFootsteps.clear();audibleOverlay.clear();}
function paintHeardFootsteps(now,eye){
 const radius=realmListeningRadius(s,me());
 if(radius<=0||(!cam.fp&&cam.scale<6))return;
 if(s.sneakServerView||now-heardFootstepsAt>.1){
  heardFootstepsAt=now;heardFootsteps=realmHeardFootsteps(s,me());
 }
 playHeardFootsteps(now,eye,radius);
 const elevations=new Map();
 audibleOverlay.paint(ctx,now,s.time,eye,radius,heardFootsteps,(x,y,cx,cy)=>{
  if(!drawingRelief)return {x:(x-cam.x)*cam.scale+cam.w/2,y:(y-cam.y)*cam.scale+cam.h/2};
  const key=cx+','+cy;
  if(!elevations.has(key))elevations.set(key,(eye.inside?realmVisualHeight(s,eye,.035):reliefHeight(s,cx,cy)+.035));
  return reliefProject(cam,x,y,elevations.get(key));
 });
}
const travel=motionBuffer(),combatPresentation=createCombatPresentation(),worldPlayback=createRealmPlayback(REALM_PLAY_RATE),soloResidents=createSoloResidentPlayback();
let catalogBusy=false,catalogLine='Rules bundled with the game';
const ON_HOST=SELF&&['localhost','127.0.0.1'].includes(location.hostname);
let connectionStatus=null,connectionError='',connectionBusy=false;
let revision=null,net=null,inputClock=performance.now(),clickPrediction=null,history=[],averageArrival=205,arrival=0,localPose=null,correction=null;
let strideX=0,strideY=0,lastVisualStride=null;
const seenLetters=new Set();
let party={},guestRoom=null,createdPartyLink='';
const incoming=OFFLINE?null:readPartyInvite(location.hash);
if(OFFLINE)$('live').hidden=true;
if(incoming){
 $('partyJoin').hidden=false;
 $('partyJoinTitle').textContent=incoming.kind==='world'?'Join with your hero and propose a world annex':'Join with your hero';
 const home=$('partyJoin').elements.home,last=get(LIVE);home.required=incoming.kind==='world';
 if(last?.key)home.value=last.key;
 const help=document.createElement('p');help.className='party-create-note';help.id='partyTransferHelp';
 help.textContent=home.required?'A world invite needs a transfer code. Your imported hero keeps their appearance.':
  'Leave the transfer code blank to create a new hero. Imported heroes keep their appearance.';
 home.closest('label')?.after(help);home.setAttribute('aria-describedby',help.id);
}
$('partyJoin').onsubmit=async e=>{
 e.preventDefault();if(!incoming||mode||busy||originFlowBusy||characterCreator.open)return;
 const f=new FormData(e.target),home=String(f.get('home')??'').trim();
 const join={action:'partyJoin',room:incoming.room,token:incoming.token,name:f.get('name'),...(home?{home}:{})};
 // World annexes and hero transfers bring the existing hero verbatim.
 if(home||incoming.kind==='world')return live(null,false,join);
 const appearance=await characterCreator.choose({kind:'guest',trigger:e.submitter});
 if(appearance)return live(null,false,{...join,appearance});
};
let guardKey=false,pointer=null,localAim=null,gatherPending=false;
let touchOwnsFacing=false,touchHeading=null,touchStrike=null;
function releaseTouchFacing(){touchOwnsFacing=false;touchHeading=null;touchStrike=null;}
const guardInputs=new Set();
let spellMediaUI=null; // Mounted alongside the ordinary elemental interface.
let cancelBlockTap=()=>{},guardEpoch=0;
let selected=null,placing=null,army=null,keys=new Set(),noticeUntil=0,dialogContext=null,drag=null,pan=false,cursor=null;
let rotatingPlacement=null;
const TURN_TAU=Math.PI*2;
const canRotatePlacement=plan=>!!plan&&(plan.type==='furniture'||Object.hasOwn(BUILD,plan.type))&&!plan.pending;
function turnPlacement(plan,step){
 if(!canRotatePlacement(plan))return;
 plan.angle=((plan.angle??plan.autoAngle??0)+step+TURN_TAU)%TURN_TAU;
}
function updatePlacementTurn(dt){
 if(!rotatingPlacement)return;
 if(rotatingPlacement!==placing||!canRotatePlacement(placing)||!gameplayControlsFree()){
  rotatingPlacement=null;return;
 }
 turnPlacement(placing,(shiftKeys.size?-1:1)*1.20*dt);
}
const interpolated=new Map(),cam={x:0,y:0,w:800,h:530,f:.64,scale:24};
const me=()=>s.players[role];
const selfCountdown=document.createElement('div'),selfCountdownText=document.createElement('strong'),selfCountdownBar=document.createElement('progress');
selfCountdown.className='self-bleedout';selfCountdown.hidden=true;
selfCountdownBar.setAttribute('aria-label','Time until bleeding out');
selfCountdownBar.max=1;selfCountdown.append(selfCountdownText,selfCountdownBar);$('meters').after(selfCountdown);
function presentSelfCountdown(p){
 const timer=mode?downedCountdown(p,p):null;
 selfCountdown.hidden=!timer;
 if(!timer)return;
 const caption='Bleeding out · '+timer.text;
 if(selfCountdownText.textContent!==caption)selfCountdownText.textContent=caption;
 selfCountdownBar.value=timer.fraction;
 selfCountdownBar.setAttribute('aria-valuetext',timer.text+' remaining');
}
const warControls=()=>mode==='solo'?realmWarControls(s,me(),{summary:true}):s.warControls;
const warPostData=()=>mode==='solo'?realmWarPostView(s,me()):s.posthouse;
const battlePlanner=createBattlePlanUI({submit:a=>warAction({...a,confirm:true}),close:()=> $('dialog').close(),
 getFeedbackPoint:()=>interfaceFeedback.current(),reportError:(message,point)=>interfaceFeedback.show(message,point),pickGate:beginMusterGatePick});
async function warAction(a){
 let result;await action(a,false,r=>{result=r;});return result??{ok:false,message:'The realm could not accept the order.'};
}
async function openWarPlan(paper=null,advisor=null){
 if(isRtsRules())return hint('Speak to your War advisor to enter Command mode.');
 const r=await warAction(paper?{action:'warPlanPaper',id:paper}:{action:'warPlanRead',...(advisor?{advisor}:{})});
 if(r.ok&&r.warPlan)open('battlePlan',r.warPlan);
}
let rtsViewCache=null,rtsViewAt=0,rtsViewWorld=null;
function rtsView(){
 if(!mode||s.warPlanning!==1)return null;
 if(mode==='live')return s.warControls?.rts??null;
 const now=performance.now();
 if(s!==rtsViewWorld||now>=rtsViewAt){rtsViewWorld=s;rtsViewAt=now+100;rtsViewCache=realmWarControls(s,me())?.rts??null;}
 return rtsViewCache;
}
const isRtsRules=()=>s.warPlanning===1&&s.rtsVersion!==0;
let lastRankRoster=null,captainMarks=null;
function visibleCaptainRanks(){
 const units=mode?rtsView()?.units??null:null;
 if(units!==lastRankRoster){lastRankRoster=units;captainMarks=units?new Map(units.filter(n=>n.captain).map(n=>[n.id,n.captainNumber??null])):null;}
 return captainMarks;
}
let commandCamera=null,commandTransition=null,rtsNextHeartbeat=0,rtsRecoveredSession=null;
// Command Mode changes the live renderer, never the saved World View.
let perspectiveHUD=null,appliedPerspective=null,perspectiveBody=null,perspectiveZoom=null,perspectiveShortcutPending=null;
let perspectiveCache=null,perspectiveCacheAt=-Infinity,perspectiveCacheBody=null;
function perspectiveView(){
 if(!mode)return null;
 if(mode==='live')return s.perspectiveView??null;
 const body=[thoughtSession,me().id,me().life,me().possessedBody].join('/'),now=performance.now();
 if(body!==perspectiveCacheBody||now>=perspectiveCacheAt+120){
  perspectiveCacheBody=body;perspectiveCacheAt=now;perspectiveCache=realmPerspectiveView(s,me());
 }
 return perspectiveCache;
}
const selectedPerspective=()=>perspectiveView()?.selected??(viewStyle==='flat'?'classic':'orthographic');
function effectivePerspective(){
 if(!mode||me().hp<=0||me().rescue||realmIsSoul(me()))return viewStyle==='flat'?'classic':'orthographic';
 const v=perspectiveView(),temp=v?.temporary;
 if(temp&&temp.until>s.time&&perspectiveModes.includes(temp.perspective))return temp.perspective;
 const selected=selectedPerspective();
 return v?.unlocked?.includes(selected)?selected:viewStyle==='flat'?'classic':'orthographic';
}
const activeWorldView=()=>commandCamera?'flat':effectivePerspective()==='classic'?'flat':'relief';
function applyPerspective(){
 const body=mode?[thoughtSession,me().id,me().life,me().possessedBody].join('/'):null;
 if(body!==perspectiveBody){perspectiveBody=body;perspectiveShortcutPending=null;appliedPerspective=null;perspectiveZoom=null;}
 const id=commandCamera?'classic':effectivePerspective(),fp=id==='first-person'||id==='third-person';
 if(id===appliedPerspective&&!!cam.fp===fp&&!!cam.commandTopDown===(id==='top-down'))return;
 const wasSpecial=appliedPerspective==='first-person'||appliedPerspective==='third-person'||appliedPerspective==='top-down';
 const special=fp||id==='top-down';
 if(special&&!wasSpecial&&perspectiveZoom==null)perspectiveZoom=cam.f;
 if(!special&&wasSpecial&&perspectiveZoom!=null&&!commandCamera){cam.f=perspectiveZoom;perspectiveZoom=null;}
 appliedPerspective=id;
 if(cam.fp)changePerspective(false);
 delete cam.commandTopDown;
 if(id==='top-down'){cam.commandTopDown=true;cam.f=Math.max(cam.f,.72);}
 if(fp){changePerspective(true,false,id);cam.f=Math.max(cam.f,.75);}
 clearInspection();selected=null;
 touchControls.refreshActions();
}
function choosePerspective(id){
 if(!perspectiveModes.includes(id))return Promise.resolve(false);
 if(!mode){viewStyle=id==='classic'?'flat':'relief';put(VIEW_PREF,viewStyle);return Promise.resolve(true);}
 return action({action:'perspective',op:'select',perspective:id}).then(ok=>{
  if(ok){
   perspectiveCacheAt=-Infinity;
   // Advanced perspectives do not overwrite the ordinary Display choice.
   if(id==='classic'||id==='orthographic'){viewStyle=id==='classic'?'flat':'relief';put(VIEW_PREF,viewStyle);}
   applyPerspective();
  }
  return ok;
 });
}
function toggleLookLock(){if(!cam.fp)return;if(document.pointerLockElement===canvas)document.exitPointerLock?.();else requestLookLock();}
function perspectiveBoom(eye){
 const y=cam.fp.yaw,dx=-Math.cos(y),dy=-Math.sin(y),base=realmVisualHeight(s,eye,.8);
 const max=eye.inside?1.05:3.6,rise=eye.inside?.20:1.5;
 let distance=0;
 // Probe every segment, never jump behind a wall or into uncharted space.
 for(let k=.16;k<=max;k+=.16){
  const x=eye.x+dx*k,y=eye.y+dy*k,h=base+rise*k/max;
  if(!explored(me(),x,y)||blocked(s,x,y)||!eye.inside&&reliefHeight(s,x,y)>h-.10)break;
  distance=k;
 }
 if(distance<.45){cam.fp.close=true;cam.x=eye.x;cam.y=eye.y;cam.h3=base;return;}
 cam.fp.close=false;cam.x=eye.x+dx*distance;cam.y=eye.y+dy*distance;cam.h3=base+rise*distance/max;
}
function rtsActor(id){return s.people?.[id]??Object.values(s.players??{}).find(p=>p.id===id);}
function rtsProjection(o,box=canvas.getBoundingClientRect()){
 const q=mapPoint(o.x,o.y,.17);
 return {x:q.x*box.width/cam.w,y:q.y*box.height/cam.h};
}
function rtsActors(ids=null){
 const eye=me(),rect=canvas.getBoundingClientRect();return (rtsView()?.units??[]).flatMap(q=>{
  if(ids&&!ids.has(q.id))return [];
  const a=rtsActor(q.id);if(!a||a.hp<=0||a.dead||a.rescue||a.inside||!fogShown(cam.mist,a.x,a.y,2)||!explored(eye,a.x,a.y))return [];
  const p=rtsProjection(interpolated.get(q.id)??a,rect);
  if(p.x<-20||p.y<-20||p.x>rect.width+20||p.y>rect.height+20||!inspectionActorVisible(eye,a))return [];
  return [{...q,p,radius:Math.max(9,Math.min(17,cam.scale*.55))}];
 });
}
function rtsMapScope(){const p=me();return [mode,key??'',s.id??s.realmId??'',s.seed,p.id,p.life??0].join('/');}
function rtsEntity(id){return rtsActor(id)??s.foes?.[id]??s.buildings?.[id]??null;}
function rtsMapKnown(o){return !!mode&&Number.isFinite(o?.x+o?.y)&&explored(me(),o.x,o.y);}
function rtsWorldPosition(id){
 const data=rtsView(),row=data?.targets?.find(x=>x.id===id)??data?.units?.find(x=>x.id===id);
 if(!row)return null;const a=rtsEntity(id)??row;
 const pose=interpolated.get(id)??a;return rtsMapKnown(pose)?pose:null;
}
function rtsTargets(){
 if(!commandCamera)return [];const eye=me(),data=rtsView(),bounds=canvas.getBoundingClientRect();
 return (data?.targets??[]).flatMap(row=>{
  const a=rtsEntity(row.id)??row,pose={...a,...interpolated.get(row.id)};
  if(!Number.isFinite(pose.x+pose.y)||!rtsMapKnown(pose)||!fogShown(cam.mist,pose.x,pose.y,2))return [];
  const p=rtsProjection(pose,bounds);
  if(p.x<-35||p.y<-35||p.x>bounds.width+35||p.y>bounds.height+35)return [];
  if(row.kind==='structure'){if(!realmShowsStructure(eye,pose))return [];}
  else if(a!==row&&!inspectionActorVisible(eye,pose))return [];
  return [{...row,p,radius:row.kind==='structure'?Math.max(11,Math.min(38,(a.radius??1)*cam.scale)):Math.max(9,Math.min(17,cam.scale*.55))}];
 });
}
function centerRtsCamera(o){
 if(!commandCamera||!rtsMapKnown(o)||distance(me(),o)>245)return false;
 pan=true;cam.x=o.x;cam.y=o.y;pointer=null;return true;
}
function rtsMapFrame(){
 if(!commandCamera)return null;const p=me(),data=rtsView(),ids=new Set(rtsHud.selectedIds?.()??[]);
 const troops=(data?.units??[]).flatMap(q=>{const a=rtsEntity(q.id);
  if(!a||a.hp<=0||a.dead||a.rescue||!rtsMapKnown(a))return [];
  return [{...a,...interpolated.get(q.id),captain:q.captain,selected:ids.has(q.id)}];});
 const contacts=(data?.targets??[]).flatMap(q=>{
  const n=rtsEntity(q.id)??q;
  if(q.kind==='ally'||!rtsMapKnown(n)||!fogShown(cam.mist,n.x,n.y,2)||q.kind!=='structure'&&n!==q&&!inspectionActorVisible(p,n))return [];
  return [interpolated.get(q.id)??n];
 });
 const sites=Object.values(s.buildings).filter(b=>b.type==='flag'&&b.hp>0&&distance(p,b)<140&&rtsMapKnown(b));
 return {scope:rtsMapScope(),leader:p,troops,contacts,sites,revision:(p.fogRevision??0)+'/'+(s.mapRevision??0),
  bounds:{x:cam.x,y:cam.y,width:cam.w/cam.scale,height:cam.h/cam.scale}};
}
function rtsMapTile(o){
 const x=Math.floor(o.x),y=Math.floor(o.y);
 if(roadAt(s,x,y))return 'road';
 const t=surfaceAt(s,x,y);
 return waterTile(t)?'water':t==='snow'||t==='ice'?'snow':t==='rock'||t==='mountain'||t==='stone'?'rock':'land';
}
async function rtsAction(a){const r=await warAction(a);rtsViewAt=0;return r;}
// null selects the whole royal escort; a Set is a manually picked subgroup.
let guardClickPending=false,guardGesture=null,guardSelection=null;
function guardPickActive(){return !!(mode&&rtsView()?.guardPick);}
function availableGuards(){
 const ids=new Set(rtsView()?.guardUnits??[]);
 return rtsActors().filter(o=>ids.has(o.id));
}
function guardPickClick(e,choice=e.button===2?'attack':'arrest',end=null){
 if(!guardPickActive()||placing||!commandCamera&&!gameplayControlsFree()||![0,2,undefined].includes(e.button))return false;
 e.preventDefault?.();e.stopImmediatePropagation?.();
 if(guardClickPending)return true;
 const box=canvas.getBoundingClientRect(),guard=availableGuards().find(q=>Math.hypot(e.clientX-box.left-q.p.x,e.clientY-box.top-q.p.y)<=q.radius);
 let n=end?null:targetAt(screen(e));
 if(!end&&drawingRelief&&!cam.fp&&!cam.commandTopDown){
  const eye=me(),mx=(e.clientX-box.left)*cam.w/box.width,my=(e.clientY-box.top)*cam.h/box.height;
  let nearest=null,best=Math.max(10,Math.min(24,cam.scale*.45));
  for(const o of [...Object.values(s.people),...Object.values(s.foes),...Object.values(s.players)]){
   if(o===eye||o.dead||o.hp<=0||o.ghost||o.rescue||o.child||o.offline||distance(eye,o)>26||!inspectionActorVisible(eye,o))continue;
   const q={...o,...interpolated.get(o.id)},z=realmVisualHeight(s,q);
   const d=Math.min(...[.03,.29,.55].map(r=>{const k=reliefProject(cam,q.x,q.y,z+r);return Math.hypot(mx-k.x,my-k.y);}));
   if(d<best){best=d;nearest={id:o.id,sel:o.role?'partner':o.creature?'enemy':'person'};}
  }
  n=nearest??n;
 }
 const isPerson=n&&['person','partner','enemy'].includes(n.sel);
 if(!end&&choice==='arrest'&&guard){guardSelection=new Set(e.shiftKey?[...(guardSelection??availableGuards().map(o=>o.id)),guard.id]:[guard.id]);return true;}
 let payload;
 if(isPerson&&!guard)payload={op:'guardTarget',target:n.id,mode:choice};
 else if(choice==='attack'){
  const start=screen(e),to=end?screen(end):null;
  const bearing=to&&Math.hypot(to.x-start.x,to.y-start.y)>.035?{faceX:to.x-start.x,faceY:to.y-start.y}:{};
  if(guardSelection?.size===0){hint('Select the guards you want to move first.');return true;}
  payload={op:'guardMove',...(guardSelection?{ids:[...guardSelection]}:{allGuards:true}),x:start.x,y:start.y,...bearing};
 }else{guardSelection=new Set();return true;}
 guardClickPending=true;
 void rtsAction({action:'rtsCommand',...payload}).finally(()=>{guardClickPending=false;});
 return true;
}
function cancelGuardPick(){
 if(!guardPickActive())return false;
 guardGesture=null;guardSelection=null;
 void rtsAction({action:'rtsCommand',op:'guardCancel'});
 return true;
}
// Royal orders use the current view (no Command Mode camera or pan lock).
const guardCapture=e=>{e.preventDefault();e.stopImmediatePropagation();};
canvas.addEventListener('pointerdown',e=>{
 if(e.pointerType==='touch'||!guardPickActive()||placing||!commandCamera&&!gameplayControlsFree()||![0,2].includes(e.button))return;
 guardCapture(e);canvas.focus({preventScroll:true});
 guardGesture={start:e,end:e,id:e.pointerId};
 try{canvas.setPointerCapture(e.pointerId);}catch{}
},true);
canvas.addEventListener('pointermove',e=>{
 if(guardGesture?.id!==e.pointerId)return;
 e.stopImmediatePropagation();guardGesture.end=e;
},true);
for(const type of ['pointerup','pointercancel','lostpointercapture'])canvas.addEventListener(type,e=>{
 if(guardGesture?.id!==e.pointerId)return;
 const {start}=guardGesture;guardGesture=null;
 if(type!=='pointerup')return;
 guardCapture(e);
 if(!guardPickActive())return;
 const moved=Math.hypot(e.clientX-start.clientX,e.clientY-start.clientY)>6;
 if(start.button===0&&moved){
  const box=canvas.getBoundingClientRect(),a={x:start.clientX-box.left,y:start.clientY-box.top},b={x:e.clientX-box.left,y:e.clientY-box.top};
  const ids=availableGuards().filter(({p})=>p.x>=Math.min(a.x,b.x)&&p.x<=Math.max(a.x,b.x)&&p.y>=Math.min(a.y,b.y)&&p.y<=Math.max(a.y,b.y)).map(o=>o.id);
  guardSelection=new Set(start.shiftKey?[...(guardSelection??availableGuards().map(o=>o.id)),...ids]:ids);
 }else guardPickClick(start,start.button===2?'attack':'arrest',moved?e:null);
},true);
function paintGuardOrders(){
 if(!guardPickActive()){guardSelection=null;guardGesture=null;return;}
 if(guardSelection?.size===0&&!guardGesture)return;
 const rect=canvas.getBoundingClientRect(),sx=cam.w/Math.max(1,rect.width),sy=cam.h/Math.max(1,rect.height);
 ctx.save();ctx.scale(sx,sy);ctx.strokeStyle='#f6d086';ctx.lineWidth=1.6;
 for(const o of availableGuards())if(!guardSelection||guardSelection.has(o.id)){ctx.beginPath();ctx.arc(o.p.x,o.p.y,Math.max(9,o.radius),0,Math.PI*2);ctx.stroke();}
 if(guardGesture){
  const {start,end}=guardGesture,x=start.clientX-rect.left,y=start.clientY-rect.top,dx=end.clientX-start.clientX,dy=end.clientY-start.clientY;
  if(Math.hypot(dx,dy)>6){
   if(start.button===0){ctx.fillStyle='rgba(246,208,134,.13)';ctx.fillRect(x,y,dx,dy);ctx.strokeRect(x,y,dx,dy);}
   else{ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(x+dx,y+dy);ctx.stroke();}
  }
 }
 ctx.restore();
}
async function enterRtsMode(id){
 if(commandCamera||commandTransition||!mode)return;
 const p=me(),scope=thoughtSession;
 const saved={scope,fp:cam.fp?{...cam.fp}:null,pan,x:cam.x,y:cam.y,f:cam.f};
 stopMotion();closeTalkOverlay();clearInspection();selected=null;placing=null;pointer=null;localAim=null;releaseTouchFacing();
 commandTransition='enter';
 try{
  const r=await rtsAction({action:'rtsCommand',op:'enter',id});
  if(!r.ok||scope!==thoughtSession||!mode||me().id!==p.id)return;
  if($('dialog').open)$('dialog').close();
  if(cam.fp)changePerspective(false);
  delete cam.fp;if(document.pointerLockElement===canvas)document.exitPointerLock?.();
  commandCamera=saved;pan=false;drawingRelief=false;delete cam.commandTopDown;landscape3d.hide();
  cam.f=Math.min(.58,Math.max(.43,cam.f));
  canvas.dataset.commandCamera='classic-2d';
  rtsNextHeartbeat=performance.now()+9000;
  rtsHud.show(true);rtsOverview.show(true);touchControls.refreshActions();canvas.focus({preventScroll:true});
 }finally{if(commandTransition==='enter')commandTransition=null;}
}
function restoreRtsCamera(){
 const old=commandCamera;if(!old)return;
 commandCamera=null;delete cam.commandTopDown;delete canvas.dataset.commandCamera;
 rtsHud.show(false);rtsOverview.show(false);pointer=null;localAim=null;releaseTouchFacing();
 cam.f=old.f;pan=old.pan;cam.x=old.x;cam.y=old.y;
 appliedPerspective=null;applyPerspective();
 if(cam.fp&&old.fp&&old.scope===thoughtSession&&!!cam.fp.third===!!old.fp.third)Object.assign(cam.fp,old.fp);
 touchControls.refreshActions();
}
async function leaveRtsMode(){
 if(!commandCamera||commandTransition)return;
 commandTransition='exit';
 try{const r=await rtsAction({action:'rtsCommand',op:'exit'});if(r.ok){restoreRtsCamera();canvas.focus({preventScroll:true});}}
 finally{if(commandTransition==='exit')commandTransition=null;}
}
function rtsAdvisorPanel(id){
 const q=rtsView();if(!q||q.advisor!==id)return '<p>Your faction no longer has this War advisor.</p>';
 const muster=q.muster;
 if(q.dismissal)return '<div class="rts-advisor-orders"><h3>War party standing down</h3><p id="rtsDismissStatus" role="status"></p><p>Your War Advisor and escort remain in your service.</p></div>';
 const backstage=dialogContext?.advisorPage??'home';
 const back=button('Back to War Advisor',{act:'rtsAdvisorPage',page:'home',id});
 if(backstage==='readiness'){
  const data=dialogContext?.advisorReadiness;
  if(!data)return '<div class="rts-advisor-orders"><h3>Troops and Armory</h3><p>No settlement report available.</p>'+back+'</div>';
  const stores=Object.entries(data.stock).filter(([,q])=>q>0).sort(([a],[b])=>display(a).localeCompare(display(b)));
  const stock=stores.length?'<ul>'+stores.map(([k,q])=>'<li>'+esc(display(k))+': '+Number(q)+'</li>').join('')+'</ul>':'<p>No surplus equipment in the Armory.</p>';
  return '<div class="rts-advisor-orders"><h3>Troops and Armory</h3><p>'+esc(data.town)+'</p><p>'+Number(data.regiments)+' regiments · '+Number(data.troops)+' troops · '+Number(data.escort)+' in your escort.</p><p>Complete kits available: '+Number(data.ready.melee??0)+' melee, '+Number(data.ready.ranged??0)+' ranged, '+Number(data.ready.magic??0)+' magic.</p><h4>Armory stock ('+Number(data.armories)+')</h4>'+stock+button('Refresh report',{act:'rtsAdvisorPage',page:'readiness',id})+' '+back+'</div>';
 }
 if(backstage==='escort')return '<div class="rts-advisor-orders"><h3>Escort duties</h3><p>Send your War Advisor and guards to defend the settlement flag, or call them back to protect you.</p><div class="interaction-quick-actions">'+button('Guard the settlement flag',{act:'rtsAdvisorPage',page:'post',id})+' '+button('Return to my side',{act:'rtsAdvisorPage',page:'recall',id})+'</div>'+back+'</div>';
 if(!q.fieldActive&&backstage!=='campaign'&&backstage!=='orders')return '<div class="rts-advisor-orders"><h3>War Advisor</h3><p>Your escort is at your service. What do you need?</p><div class="interaction-quick-actions">'+button(muster?.captains?.some(c=>c.sent)?'Manage muster requests':'Start a new war party',{act:'rtsAdvisorPage',page:'campaign',id})+' '+button('Give the advisor an assignment',{act:'rtsAdvisorPage',page:'escort',id})+' '+button('Check troops and Armory',{act:'rtsAdvisorPage',page:'readiness',id})+'</div></div>';
 if(muster&&muster.phase!=='active'){
  const checked=dialogContext?.musterSelection??[];
  const list=muster.captains.map(c=>'<label><input type="checkbox" name="inviteCaptain" value="'+esc(c.id)+'" '+(c.sent?'disabled':checked.includes(c.id)?'checked':'')+'> '+esc(c.name)+' · '+esc(c.town)+' ('+c.count+')</label>').join('');
  return '<div class="rts-advisor-orders"><p>Send the muster call here, or address a war-party request yourself at the Post Office.</p>'+
   '<div class="interaction-muster"><section class="interaction-group"><h3>Invite captains</h3>'+button('Send muster requests',{act:'rtsMusterInvite',id})+'<div class="rts-address-list">'+list+'</div></section>'+
   '<section class="interaction-group"><h3>Replies & arrivals</h3>'+button('Muster the troops',{act:'rtsMusterStart',id})+'<div id="rtsMusterStatus" data-recruiting="1" aria-live="polite"></div></section></div>'+
   '<p class="dim">Start with any regiment that has reached the town flag. Say "Form up" where your War Advisor can hear you; late regiments will join when they arrive.</p>'+back+'</div>';
 }
 const captains=q.units.filter(n=>n.selectable&&n.captain&&n.captainNumber).sort((a,b)=>a.captainNumber-b.captainNumber);
 const capt=captains.map(n=>'<label><input type="checkbox" name="captain" value="'+n.captainNumber+'"'+(dialogContext?.addressCaptains?.includes(String(n.captainNumber))?' checked':'')+'> '+n.captainNumber+' · '+esc(n.name)+'</label>').join('');
 const types=['Melee','Ranged','Magic'].map(type=>'<label><input type="checkbox" name="troop" value="'+type+'"'+(dialogContext?.addressTypes?.includes(type)?' checked':'')+'> '+type+'</label>').join('');
 const preferred=['Movement','Field camp','Formation','Engagement','Facing','Map orders','Campaign'];
 const categoryRank=name=>preferred.includes(name)?preferred.indexOf(name):preferred.length;
 const commandMenu=[...RTS_SPOKEN_MENU].sort(([a],[b])=>categoryRank(a)-categoryRank(b));
 const page=commandMenu.some(([name])=>name===dialogContext.advisorCommandGroup)?dialogContext.advisorCommandGroup:'Movement';
 const section=(name,lines)=>'<section class="interaction-group rts-command-group" data-command-group="'+esc(name)+'" data-current="'+(page===name)+'"><h3>'+esc(name)+'</h3><div class="interaction-actions">'+lines.map(([line,tip])=>button(line,{act:'rtsSpeak',line,...(name==='Map orders'?{map:'1'}:{})}).replace('<button ','<button aria-label="'+esc(line)+'" title="'+esc(tip)+'" ')).join(' ')+'</div></section>';
 return '<div class="rts-advisor-orders interaction-command-board"><div class="interaction-command-header"><div><p>Call captains by number or troops by type, wait for “Sir!”, then give the order.</p><p id="rtsVoiceStatus" class="dim" role="status"></p></div>'+
 '<div class="interaction-quick-actions">'+(!commandCamera&&q.canCommand?button('Command mode',{act:'rtsEnter',id}):'')+button('Call all troops',{act:'rtsSpeak',line:'All troops'})+'</div></div>'+
 '<details class="interaction-address" data-keep-detail="rtsAddress"><summary>Who should answer?</summary><form id="rtsAddress">'+
 '<div class="rts-address-list">'+types+capt+'</div><button type="submit">Call checked troops</button></form></details>'+
 '<nav class="interaction-command-categories" aria-label="Command categories">'+commandMenu.map(([name])=>button(name,{act:'rtsCommandGroup',group:name}).replace('<button ','<button type="button" aria-label="'+esc(name)+'" aria-pressed="'+(name===page)+'" ')).join('')+'</nav>'+
 '<div class="interaction-command-grid">'+commandMenu.map(([name,lines])=>section(name,lines)).join('')+'</div>'+
 (muster?'<details data-keep-detail="warMusterLog"><summary>Replies & arrivals</summary><div id="rtsMusterStatus" aria-live="polite"></div></details>':'')+
 '<p class="dim">You can also use Nearby Talk or Shout. Try “Captain 1, 2” or “Melee + ranged”. “All troops” clears the address.</p></div>';

}
document.addEventListener('change',e=>{
 if(dialogContext?.which==='warAdvisor'&&e.target.closest?.('#rtsAddress')){
  dialogContext.addressCaptains=[...$('body').querySelectorAll('#rtsAddress input[name=captain]:checked')].map(el=>el.value);
  dialogContext.addressTypes=[...$('body').querySelectorAll('#rtsAddress input[name=troop]:checked')].map(el=>el.value);
 }
 if(dialogContext?.which==='warAdvisor'&&e.target.matches?.('input[name=inviteCaptain]'))
  dialogContext.musterSelection=[...$('body').querySelectorAll('input[name=inviteCaptain]:checked')].map(el=>el.value);
});
function syncRtsVoice(){
 const view=rtsView(),state=view?.speech,el=$('rtsVoiceStatus'),m=$('rtsMusterStatus'),dismiss=$('rtsDismissStatus');
 if(dialogContext?.which==='warAdvisor'&&!!dismiss!==!!view?.dismissal&&(dismiss||m||el)){if(dismiss&&!view?.dismissal)dialogContext.advisorPage='home';body(true);return;}
 if(dismiss&&view?.dismissal){
  const {awaiting,returning,runners}=view.dismissal;
  const status=awaiting+' awaiting word · '+returning+' regrouping or returning · '+runners+' runners traveling';
  if(dismiss.textContent!==status)dismiss.textContent=status;
 }
 if(m&&view?.muster){
  if(view.muster.phase==='active'&&m.dataset.recruiting==='1'){body(true);return;}
  const markup=view.muster.captains.map(c=>'<p><b>'+esc(c.name)+'</b> · '+esc(c.phase)+'<br>'+esc(c.reply??(c.sent?'No reply delivered yet.':'No request sent.'))+'<br>'+esc(c.phase==='Formed up'?'Ready for orders.':c.phase==='Forming by the town flag'?'Joining the muster now.':c.reported?'Arrival reported.':c.arrived?'At the town flag; messenger en route.':'Not arrived.')+'</p>').join('');
  if(m.dataset.content!==markup){m.dataset.content=markup;m.innerHTML=markup;}
 }
 if(!el)return;
 const line=state?.feedback??(state?.busy?'Relaying…':state?.addressee?'Addressing: '+state.addressee:'Addressing: all troops in earshot');
 if(el.textContent!==line)el.textContent=line;
}
async function speakRtsShortcut(line,map=false){
 if(map&&!commandCamera){
  const n=rtsView()?.advisor;if(n)await enterRtsMode(n);
  if(!commandCamera)return false;
 }
 const r=await speakRealmLine(line,'talk');
 if(!r.ok)hint(r.message);
 if(r.war?.mapOrder&&$('dialog').open)$('dialog').close();
 syncRtsVoice();
 return r.ok&&r.war?.ok!==false;
}
let warChallengeSeen=null;
const warTalkButton=(label,text=label)=>button(label,{act:'warSpeak',line:text});
async function speakWarShortcut(line){
 const r=await speakRealmLine(line,'talk');
 if(r.war?.message)hint(r.war.message);else if(!r.ok)hint(r.message);
 return r.ok&&r.war?.ok!==false;
}
function beginMusterGatePick(view,choose){
 const plan={type:'musterGate',view,choose};
 $('dialog').close();placing=plan;touchInspect=false;cursor=null;placementPreview=null;
 canvas.focus({preventScroll:true});hint('Click a marked camp gate. Zoom out if needed. Esc returns to the plan.');
}
function resumeMusterGatePick(side=null){
 const plan=placing;if(plan?.type!=='musterGate')return;
 placing=null;cursor=null;drag=null;
 plan.choose(side);open('battlePlan',plan.view);
}
function musterGateAt(e){
 const plan=placing,w=warControls();
 if(plan?.type!=='musterGate'||w?.camp?.id!==plan.view.camp.id||!w.camp.nearTable&&!w.watch?.nearAdvisor){resumeMusterGatePick();return;}
 const pt=screen(e),rect=canvas.getBoundingClientRect(),near=Object.entries(w.camp.gates??{}).filter(([,g])=>g.built).map(([key,g])=>{
  const q=mapPoint(g.x,g.y,.68);
  return {key,score:Math.min(q.behind?Infinity:Math.hypot(e.clientX-rect.left-q.x,e.clientY-rect.top-q.y),Math.hypot(pt.x-g.x,pt.y-g.y)*cam.scale)};
 }).sort((a,b)=>a.score-b.score)[0];
 if(near&&near.score<Math.max(16,cam.scale*.93))resumeMusterGatePick(near.key);
 else hint('Click one of the marked gates, or press Esc to return.');
}

const warAdvisorStamp=s=>JSON.stringify([s?.phase,s?.pending,s?.fieldMarch,s?.selectedRows,s?.front,s?.executing,s?.musterBlock,s?.staging]);
function warAdvisorPanel(){
 if(isRtsRules())return rtsAdvisorPanel(dialogContext?.context);
 const status=warControls()?.status;if(!status)return '<p>No active battle plan.</p>';
 const field=['mustered','preparing','battle'].includes(status.phase),preparing=['preparing','battle'].includes(status.phase);
 const selected=status.selectedRows??[status.selected??0];
 const order=(label,description,text=label,enabled=true)=>'<button type="button" class="war-advisor-order" data-act="warSpeak" data-line="'+esc(text)+'"'+(enabled?'':' disabled')+'><strong>'+esc(label)+'</strong><span>'+esc(description)+'</span></button>';
 const group=(title,contents)=>'<section><h3>'+title+'</h3>'+contents+'</section>';
 const read=({following:'Following your route',holding:'Holding position',marching:'Marching on the old bearing'})[status.fieldMarch]??({assembling:'Mustering',falling:'Returning to camp',resting:'In camp',draft:'Awaiting the bell',battle:'Battle orders in progress',preparing:'Ready for battle'})[status.phase]??'Formed outside the gate';
 return '<div class="war-advisor-panel" data-orders-state="'+esc(warAdvisorStamp(status))+'"><p class="war-advisor-state" role="status"><b>'+esc(status.pending?'Relaying order...':read)+'</b>'+
 (status.phase==='assembling'?'<span>'+esc(status.musterBlock??(status.staging==='waiting'?'Meet your regiments outside the gate.':'The regiments are forming up.'))+'</span>':'')+'</p>'+
 '<p>Say the order in Talk or choose it below. Your advisor repeats it aloud and the captains answer.</p>'+
 group('March','<div class="war-advisor-grid">'+
 order('Form up for march','Rows follow the path you walk.','Form up for march',(status.phase==='mustered'||status.phase==='preparing')&&status.fieldMarch!=='following')+
 order('Hold!','Rows stop. Your escort stays with you.','Hold!',field&&status.fieldMarch!=='holding')+
 order('Prepare for battle','Move the battle rows in front of you and face the settlement.','Prepare for battle',field&&!preparing)+'</div>')+
 group('Battle rows','<div class="war-advisor-rows" aria-label="Select a battle row">'+Array.from({length:status.rows},(_,i)=>'<button type="button" data-act="warSpeak" data-line="Battle row '+(i+1)+'" aria-label="Battle row '+(i+1)+'" aria-pressed="'+selected.includes(i)+'" aria-disabled="'+(!field&&status.phase!=='assembling')+'"'+(field||status.phase==='assembling'?'':' disabled')+'>'+(i+1)+'</button>').join('')+
 '</div><p>Selected: '+selected.map(i=>i+1).join(', ')+'. To select several, say "Battle row 1, 3" in Talk.</p><div class="war-advisor-grid">'+
 order('Commence selected rows','Send the selected rows from their current positions. No swap is required.','Commence selected rows',preparing&&status.executing==null&&status.prepared!==false)+
 order('Swap with front','Move one selected row to the front.','Swap with front',preparing&&selected.length===1&&selected[0]!==status.front)+'</div>')+
 group('Camp &amp; withdrawal','<div class="war-advisor-grid">'+
 order('Return to camp','Regroup by regiment and resume duties.','Return to camp',field||status.phase==='assembling')+
 order('Mass retreat','Withdraw to camp immediately.','Mass retreat',field||status.phase==='assembling')+
 order('Prepare to muster','Gather at camp for the bell.','Prepare to muster',status.phase==='resting')+'</div>')+
 '<details><summary>Other orders</summary><div class="war-advisor-grid">'+order('Forward march','March on the current bearing.','Forward march',field)+order('Reverse march','Move back on the current bearing.','Reverse march',field)+order('At ease','Stand down and regroup at camp.','At ease',field)+'</div></details></div>';
}
function fieldCampAccessPanel(which){
 const a=warControls()?.access;
 if(which==='fieldCampPolicy')return a?.policy?'<p>Allow visitors for:</p>'+Object.entries(a.reasons).map(([key,label])=>'<label><input type="checkbox" data-field-camp-policy="'+esc(key)+'"'+(a.policy.rules[key]?' checked':'')+'> '+esc(label)+'</label><br>').join(''):'<p>The assigned gate captain is no longer in speaking range.</p>';
 if(!a?.gate?.guard)return '<p>No guard is available at this gate.</p>';
 return '<p>Halt! State your business!</p><div class="replyChoices">'+Object.entries(a.reasons).map(([key,label])=>button(label,{act:'fieldCampEntryRequest',reason:key,id:a.gate.id})).join(' ')+'</div>';
}
function warPolicyPanel(){
 const w=warControls()?.watch;
 if(!w?.policy)return '<p>Speak to the guard beside the command tent entrance.</p>';
 return '<p>Check the reasons the guards should accept.</p>'+Object.entries(w.reasons).map(([key,text])=>'<label><input type="checkbox" data-camp-policy="'+esc(key)+'"'+(w.policy[key]?' checked':'')+'> '+esc(text)+'</label><br>').join('');
}
function warChallengePanel(){
 const w=warControls()?.watch;
 if(!w?.encounter)return '<p>There is no active challenge at the gate.</p>';
 return '<p>Halt! State your business!</p><div class="replyChoices">'+Object.values(w.reasons).map(text=>warTalkButton(text)).join(' ')+'</div>';
}
async function warField(a){
 interactiveMenu(false,true);
 if(a==='advisor'){
  const w=warControls(),n=w?.rts?.advisor??w?.watch?.advisor;
  if(n)return talkTo(n);
  return hint(isRtsRules()?'Speak with a captain in your faction to appoint a War advisor.':'Assign a War advisor at the command table first.');
 }
 if(a==='talk'){talkVoice='talk';return openTalk();}
 if(a==='warPlanNext'||a==='warPlanPrevious')return action({action:'warPlanSelect',delta:a==='warPlanNext'?1:-1});
 return action({action:a});
}
 $('soulCancel').onclick=async()=>{
  interactiveMenu(false);
  if(me().livestockHandling){interruptChannelFromInput();canvas.focus({preventScroll:true});return;}
  stopMotion();if(await action({action:'soulCancel'}))canvas.focus({preventScroll:true});
 };
 async function trySoulVessel(point=null){
  const p=me(),eye=mode==='live'?(localPose??p):p;
  const found=Object.values(s.soulWorld?.vessels??{}).filter(v=>(v.inside??null)===(eye.inside??null)&&matchingHouseFloor(v,eye)&&distance(eye,v)<=1.6&&(!point||distance(point,v)<=.8))
   .sort((a,b)=>distance(a,eye)-distance(b,eye))[0];
  if(!found){hint('Move next to an empty vessel first.');return;}
  stopMotion();await action({action:'soulPossess',id:found.id});
 }
 let markedSoulFall=null;
 const corporealControls=['areaSearch','pack','spellbook','special','quests','build','ledger','talk','unstuck','attack','block','nearbyHeights','warField','partyPing'];
 const corporealPanels=new Set(['areaSearch','boat','skills','pack','crafting','spellbook','elementalGrimoire','spellMedia','special','quests','build','ledger','talk','familyTree','furniture','building','construction','corpse','bodyCart','terrain','site','resident','requisition','ballista','posthouse','warCamp','fieldCampStaff','battlePlan','foundFaction','bed','lockedDoor','node','parley','rescue','social']);
 function soulStatus(p){
  if(p.magicStudy)return 'Studying a spell lesson · '+Math.max(1,Math.ceil(p.magicStudy.remaining))+'s · stay still';
  if(p.magicFizzleUntil>s.time)return 'The unmastered spell fizzled.';
  const lesson=magicLessonStatus(p);
  if(lesson&&!p.soulChannel&&!p.soulTether&&!p.bandageChannel&&!realmIsSoul(p))return lesson;
  if(p.bandageChannel)return 'Applying cloth bandage · '+Math.max(1,Math.ceil(p.bandageChannel.remaining??3))+'s · stay still';
  if(p.soulChannel){
   const left=Math.max(0,Math.ceil((p.soulChannel.until-realmCalendarTime(s))/DAY*24));
   return left?'Creating homunculus · '+left+' in-game '+(left===1?'hour':'hours')+' left':'Homunculus ready · finish from quick controls';
  }
  if(!realmIsSoul(p))return p.soulTether?'Possessing a vessel · return from quick controls':'';
  if(p.soulPossession)return 'Possessing vessel · '+Math.ceil(p.soulPossession.remaining)+'s · stay still';
  const left=Math.max(0,Math.ceil(((p.soulDue??0)-realmCalendarTime(s))/DAY*24));
  return (p.soulForm==='orb'?'Ghost Mode · move into a vessel':'Ghost · Interact near an empty vessel')+(p.soulTether?' · tethered':' · '+Math.floor(left/24)+'d '+left%24+'h left');
 }

const overheadSpeech=createRealmSpeechOverlay($('speechLayer'));
const privateThoughts=createRealmThoughts();
const THOUGHTS_PREF='ember-realms-v1-thought-bubbles';
let thoughtBubbles=get(THOUGHTS_PREF)!==false;
let thoughtSession=0;
const thoughtOwner=p=>p&&!realmIsSoul(p)&&p.hp>0?(p.familyIdentity??p.livingId??p.id)+':'+(p.life??0):null;
const heardSpeech=createRealmHearingLog();
let talkVoice='talk',talkActive=false,talkEpoch=0;
 const chatInput=$('nearbyTalkInput'),chatForm=$('nearbyTalkForm'),chatStatus=$('nearbyTalkStatus');
 const talkFeed=createRealmTalkFeed({panel:$('nearbyChat'),list:$('nearbyChatLog'),scroll:$('nearbyChatScroll'),
  older:$('nearbyChatOlder'),latest:$('nearbyChatLatest'),empty:$('nearbyChatEmpty')});
const chatPanel=$('nearbyChat'),voicePicker=$('nearbyVoicePicker'),voiceToggle=$('nearbyVoiceToggle'),voiceOptions=$('nearbyVoiceOptions'),voiceValue=$('nearbyTalkVoice');
const talkChoices=[...voiceOptions.querySelectorAll('[data-nearby-voice]')];
const chatHome=chatPanel.parentNode,chatNext=chatPanel.nextSibling;
function frontNearbyChat(on){
 if(on===chatPanel.classList.contains('chat-front'))return;
 if(on){
  const r=chatPanel.getBoundingClientRect();
  if(!r.width||!r.height)return;
  for(const [name,n] of [['x',r.x],['y',r.y],['w',r.width],['h',r.height]])chatPanel.style.setProperty('--chat-front-'+name,n+'px');
  chatPanel.classList.add('chat-front');document.body.append(chatPanel);
 }else{
  chatHome.insertBefore(chatPanel,chatNext);chatPanel.classList.remove('chat-front');
  for(const name of ['x','y','w','h'])chatPanel.style.removeProperty('--chat-front-'+name);
 }
}
function syncNearbyVoice(){
 voiceValue.value=talkVoice;voiceToggle.textContent=REALM_VOICES[talkVoice];
 voiceToggle.setAttribute('aria-label','Voice range: '+REALM_VOICES[talkVoice]);
 for(const option of talkChoices)option.setAttribute('aria-pressed',String(option.dataset.nearbyVoice===talkVoice));
}
function showNearbyVoice(show=false){
 voiceOptions.hidden=!show;voiceToggle.setAttribute('aria-expanded',String(show));
 chatPanel.classList.toggle('is-choosing-voice',show);frontNearbyChat(show||talkActive);
}
voiceToggle.addEventListener('click',()=>{
 const show=voiceOptions.hidden;showNearbyVoice(show);
 if(show)talkChoices.find(option=>option.dataset.nearbyVoice===talkVoice)?.focus({preventScroll:true});
 else if(talkActive)chatInput.focus({preventScroll:true});else voiceToggle.blur();
});
voiceOptions.addEventListener('click',e=>{
 const option=e.target.closest('[data-nearby-voice]');if(!option)return;
 talkVoice=realmVoice(option.dataset.nearbyVoice);syncNearbyVoice();showNearbyVoice();
 if(talkActive)chatInput.focus({preventScroll:true});else option.blur();
});
voicePicker.addEventListener('keydown',e=>{
 if(!['ArrowUp','ArrowDown','Home','End'].includes(e.key))return;
 e.preventDefault();e.stopPropagation();
 if(voiceOptions.hidden)showNearbyVoice(true);
 const index=talkChoices.indexOf(document.activeElement),count=talkChoices.length;
 const next=e.key==='Home'?0:e.key==='End'?count-1:index<0?talkChoices.findIndex(n=>n.dataset.nearbyVoice===talkVoice):(index+(e.key==='ArrowDown'?1:-1)+count)%count;
 talkChoices[next]?.focus({preventScroll:true});
});
 function closeTalkOverlay(focus=false){
  const was=talkActive||!voiceOptions.hidden;talkActive=false;talkEpoch++;chatPanel.classList.remove('is-writing');showNearbyVoice();
  if(chatPanel.contains(document.activeElement))document.activeElement.blur();
  chatInput.value='';chatStatus.textContent='';if(was)hudDock.collapseMobile('chat');if(focus&&was)canvas.focus({preventScroll:true});
 }
 function activateTalkOverlay(preferShout=false){
  if(commandTransition)return;
  if(!mode||sheetBlocksMovement()||layoutEditor.active())return;
  if(realmIsSoul(me())||me().soulChannel){closeTalkOverlay();hint('You cannot speak in this state.');return;}
  if(mode==='live'&&!SELF){hint('Talk is available on the dedicated host.');return;}
  interactiveMenu(false);hudDock.reveal('chat');
  if(!talkActive){stopMotion();talkActive=true;padMovementNeedsCenter=true;padGuardNeedsRelease=true;
   if(document.pointerLockElement===canvas)document.exitPointerLock?.();
   chatPanel.classList.add('is-writing');frontNearbyChat(true);
  }
  if(preferShout===true)talkVoice='shout';
  syncNearbyVoice();chatInput.focus({preventScroll:true});
 }
 chatInput.addEventListener('focus',activateTalkOverlay);
 chatPanel.addEventListener('focusout',e=>{
  if(!talkActive||e.relatedTarget&&chatPanel.contains(e.relatedTarget))return;
  const epoch=talkEpoch;
  // Moving from the text box to Voice or Send must not discard the draft.
  setTimeout(()=>{if(talkActive&&talkEpoch===epoch&&!chatPanel.contains(document.activeElement))closeTalkOverlay();},0);
 });

 document.addEventListener('pointerdown',e=>{
  if((talkActive||!voiceOptions.hidden)&&!e.target.closest?.('#nearbyChat,.realm-pad-keyboard'))closeTalkOverlay();
 },true);
function renderHeardNearby(now=performance.now()){
 const list=$('heardNearby');if(!list||dialogContext?.which!=='talk'||!$('dialog').open)return;
 const heard=heardSpeech.read(now);
 if(list.dataset.version===String(heardSpeech.version))return;
 list.dataset.version=String(heardSpeech.version);
 const doc=list.ownerDocument,rows=heard.map(q=>{
  const li=doc.createElement('li'),from=doc.createElement('strong'),line=doc.createElement('span');
  from.textContent=q.name+(q.voice==='talk'?'':' · '+REALM_VOICES[q.voice])+(q.clarity===0?' · too far to make out':q.clarity<100?' · muffled':'');
  line.textContent=q.text;line.dir='auto';li.append(from,line);return li;
 });
 list.replaceChildren(...rows);
 $('heardNearbyEmpty').hidden=rows.length>0;
}
function receiveNearbySpeech(payload,now=performance.now()){
 overheadSpeech.receive(payload,now);
 const nameFor=id=>Object.values(s.players).find(p=>p.id===id)?.name??s.people[id]?.name;
 heardSpeech.receive(payload,now,me().id,nameFor);
 talkFeed.receive(payload,me().id,nameFor);
 renderHeardNearby(now);
}
function clearTalkDraft(){
 const input=$('talkInput'),status=$('talkStatus');
 if(input)input.value='';
 if(status)status.textContent='';
}

const soloSpeech=createRealmSpeechStore();
let soloSpeechRoom=0;
function drawPlayerSpeech(t){
 if(!mode)return;
 const self=me(),thought=thoughtBubbles&&!heldAttack&&!drag?.gatherHold&&!drag?.gatherConsumed&&!earthPress?privateThoughts.current(thoughtOwner(self),t):null;
 if(!overheadSpeech.active()&&!thought)return;
 const ox=canvas.offsetLeft,oy=canvas.offsetTop;
 overheadSpeech.frame(t,(id,hasThought)=>{
  const p=Object.values(s.players).find(p=>p.id===id)??s.people[id];
  if(!p||p.offline||p.ghost&&p!==self)return null;
  const eye={...self,...interpolated.get(self.id)},who={...p,...interpolated.get(p.id)};
  if(p!==self&&((eye.inside??null)!==(who.inside??null)||!matchingHouseFloor(eye,who)||
    !explored(self,who.x,who.y)||!fogShown(cam.mist,who.x,who.y,1)))return null;
  if(p===self&&cam.fp)return {x:ox+cam.w*.5,y:oy+54,firstPerson:true};
  const q=drawingRelief?reliefProject(cam,who.x,who.y,realmVisualHeight(s,who,1.18)):
   {x:(who.x-cam.x)*cam.scale+cam.w*.5,y:(who.y-cam.y)*cam.scale+cam.h*.5-Math.max(12,cam.scale*.56)};
  return !q.behind&&q.x>=0&&q.y>=0&&q.x<=cam.w&&q.y<=cam.h?{x:q.x+ox,y:q.y+oy}:
   hasThought&&p===self?{x:ox+cam.w*.5,y:oy+54,firstPerson:true}:null;
 },$('speechLayer').clientWidth,$('speechLayer').clientHeight,thought);
}
$('resume').hidden=!(get(KEY)||!OFFLINE&&get(LIVE));
$('otherSaves').hidden=OFFLINE||!(get(ARCHIVE)?.length||get(LIVE+'-guest')?.length);
$('otherSaves').onclick=()=>open('saves');
function hint(text){const notice=$('notice');if(notice.textContent!==text)notice.textContent=text;noticeUntil=performance.now()+4600;}
function thoughtNote(text){
 if(quietRealmFeedback(text))return;
 const p=mode?me():null,owner=thoughtOwner(p);
 if(thoughtBubbles&&owner&&privateThoughts.feedback(owner,p.id,text,performance.now()))return;
 hint(text);
}
const screenshots=createScreenshotControl({button:$('captureScreenshot'),download:$('downloadScreenshot'),canvas,
 canCapture:()=>!!mode&&!document.hidden&&!sheetBlocksMovement(),notice:hint});
function html(el,value){if(el.dataset.rendered!==value){el.innerHTML=value;el.dataset.rendered=value;}}
let socialPeers={},socialMark='',socialPingAt=0;
async function request(a,gameplay=false){
 if(mode==='live'&&a.motion)a={...a,motionClearance:me().clearanceMove??0};
 if(a.action==='status'&&s.socialView&&rtt>0&&performance.now()>=socialPingAt){
  socialPingAt=performance.now()+12_000;
  a={...a,socialPing:Math.round(rtt/10)*10};
 }
 if(guestRoom&&!a.key&&!a.room)a={...a,room:guestRoom};
 const sent=performance.now();
 const r=await fetch('/api/realms',{method:'POST',credentials:'same-origin',cache:'no-store',headers:{'Content-Type':'application/json'},body:JSON.stringify(revision!==null&&(a.key||a.room)?{...a,revision}:a),signal:AbortSignal.timeout(gameplay?5000:4600)});
 if(!r.ok)throw Error('Realm connection interrupted.');
 const headersAt=performance.now(),raw=await r.text(),bodyAt=performance.now();
 const v=JSON.parse(raw),done=performance.now();
 rtt=done-sent;replyTransfer=bodyAt-headersAt;replyDecode=done-bodyAt;
 serverWork={};
 for(const row of (r.headers.get('Server-Timing')??'').split(',')){
  const m=/^\s*(realm|save|frame)\s*;\s*dur=(\d+(?:\.\d+)?)/.exec(row);
  if(m)serverWork[m[1]]=Number(m[2]);
 }
 return v;
}
function receive(v,a={}){
 if(v.ok)realmAudioContact=performance.now();
 if(!v.ok){
  if(v.accessRevoked){changePerspective(false);net?.close();net=null;mode=null;playLayout();guestRoom=null;travel.reset();$('dialog').close();$('lobby').hidden=false;$('lobbyStatus').textContent=v.error;}
  else if(a.action!=='status'&&!interfaceRequests.has(a))hint(v.error||'Network request failed.');
  return false;
 }
 const sightRuleWasVisible=maySeeSightRule();
 const oldClaimGrant=JSON.stringify(s.socialView?.grants?.claim??[]);
 if(v.party){
  party=v.party;
 }
 if(v.world||v.patch){
  const wasResting=!!(me().rest||me().marketStallOpen);
  const t=s.time,lives=new Map(Object.values(s.players).map(p=>[p.id,{life:p.life??0,body:p.possessedBody,spirit:!!p.soulForm}]));
  const formerDeveloperMove=me().developerMove;
  const clearances=new Map(Object.values(s.players).map(p=>[p.id,p.clearanceMove??0]));
  if(v.patch){
   if(v.from!==revision){revision=null;return false;}
   for(const k of v.patch.unset??[])delete s[k];
   for(const [k,vv] of Object.entries(v.patch.set))s[k]=vv;
   const merge=(o,{put,del})=>{Object.assign(o,put);for(const id of del)delete o[id];};
   for(const [k,changes] of Object.entries(v.patch.maps)){
    const bank=s[k]??={};merge(bank,changes);if(k==='fineWater')syncFineWaterPatch(bank,changes);
   }
   const hero=s.players[v.role];merge(hero,v.patch.hero);merge(hero.vision,v.patch.vision);if(v.patch.peers)merge(s.players,v.patch.peers);
  }else s=v.world;
  revision=v.revision??null;role=v.role;active=v.active;
  const mark=performance.now();
  const changed=Object.values(s.players).filter(o=>lives.has(o.id)&&!lives.get(o.id).spirit&&!o.soulForm&&lives.get(o.id).body===o.possessedBody&&lives.get(o.id).life!==(o.life??0));
  if(t>s.time||changed.length){history=[];worldPlayback.reset();interpolated.clear();footSplashes.clear();resetFootstepOverlay();}
  if(changed.some(o=>o.id===me().id))presentNewLife();
  for(const p of Object.values(s.players))if(clearances.has(p.id)&&clearances.get(p.id)!==(p.clearanceMove??0)){
   for(const frame of history)frame.actors.delete(p.id);
   interpolated.delete(p.id);
   if(p===me()){
    travel.reset();localPose={...p};correction=null;clickPrediction=null;strideX=strideY=0;lastVisualStride=null;pan=false;
    cancelBlockTap();guardEpoch++;guardInputs.clear();guardKey=false;$('block').setAttribute('aria-pressed','false');
    if(p.developerMove>0&&p.developerMove!==formerDeveloperMove)snapDeveloperArrival(p);
   }
  }
  if(!history.length||history.at(-1).time<s.time){
   if(arrival)averageArrival=.87*averageArrival+.13*Math.min(900,mark-arrival);
   arrival=mark;worldPlayback.sample(s.time,mark);history.push({time:s.time,actors:realmActorSamples(s,cam,me())});
   if(history.length>12)history.shift();
  }
  if(mode==='live'&&(me().rest||me().marketStallOpen)){
   if(!wasResting)travel.reset();
   localPose={...me()};correction=null;clickPrediction=null;strideX=strideY=0;lastVisualStride=null;
  }else if(localPose&&mode==='live'&&!clickPrediction){
   const predicted=travel.replay(s,me());
   const changedFloor=predicted.inside!==localPose.inside||
     Math.abs((predicted.houseHeight??0)-(localPose.houseHeight??0))>.22||
     predicted.houseRamp!==localPose.houseRamp;
   correction=changedFloor?null:realmTravelOffset(localPose,correction,predicted);
   // Stamina, wall contacts and future inputs start from the accepted
   // position. The rendered offset is never replayed as movement.
   localPose=predicted;
   if(changedFloor){strideX=strideY=0;lastVisualStride=null;}
  }
  if(!movingInput()&&clickPrediction&&(me().goal||a.action==='move')){
   clickPrediction.confirmed=true;
   if(!me().goal&&a.action==='move'&&!v.result?.ok)clickPrediction=null;
  }
 }
 if(dialogContext?.which==='gameOptions'&&sightRuleWasVisible!==maySeeSightRule())body();
 if(Array.isArray(v.pings))receivePartyPings(v.pings,performance.now(),Math.min(600,rtt*.5));
 if(Array.isArray(v.speech))receiveNearbySpeech(v.speech);
 if(v.socialView){
  s.socialView=v.socialView;socialPeers=v.socialPeers??{};
  if(['building','resident'].includes(dialogContext?.which)&&oldClaimGrant!==JSON.stringify(v.socialView.grants?.claim??[]))body();
  const badge=$('friendsMenu'),count=v.socialView.incoming.length;
  badge.textContent=count?'Friends ('+count+' new)':'Friends';badge.hidden=realmIsSoul(me());
  const mark=JSON.stringify([v.socialView,socialPeers]);
  if(mark!==socialMark){
   socialMark=mark;
   if(dialogContext?.which==='social'){
    const focus=document.activeElement,prior=focus?.closest?.('#body [data-act]')?JSON.stringify({...focus.dataset}):null;
    body();
    if(prior&&focus!==document.activeElement)
     [...$('body').querySelectorAll('[data-act]')].find(b=>JSON.stringify({...b.dataset})===prior)?.focus({preventScroll:true});
   }
  }
 }else if(v.world){
  delete s.socialView;socialPeers={};socialMark='';$('friendsMenu').hidden=true;
 }
 updateInviteHud();
 return true;
}
let touchX=0,touchY=0,touchSprint=false;
let padX=0,padY=0,padSprint=false,padAimLocked=false,padCursorMode=false,padCursor=null,padAt=0,padScope=null,padReady=false,padWasPlacing=false,padMovementNeedsCenter=false,padGuardNeedsRelease=false,padOwnsCursor=false;
const realmPad=createRealmGamepad(),padMenus=createRealmPadMenus(),reticle=document.createElement('div');
const padActivityButtons=Object.values(PAD).filter(i=>i<PAD.up);
let padDrivingTouch=false;
function yieldPadCursor(event){
 if(event.isTrusted&&!(typeof event.key==='string'&&event.key.startsWith('Gamepad'))){
  padOwnsCursor=false;padCursorMode=false;padCursor=null;reticle.hidden=true;
  if(event.pointerType==='touch'&&padDrivingTouch){padDrivingTouch=false;touchControls.refreshActions();}
 }
}
document.addEventListener('pointerdown',yieldPadCursor,true);
canvas.addEventListener('pointermove',yieldPadCursor,true);
document.addEventListener('keydown',yieldPadCursor,true);
reticle.className='realm-gamepad-reticle';reticle.hidden=true;reticle.setAttribute('aria-hidden','true');canvas.parentElement.append(reticle);

function setTouchSprint(on){
 touchSprint=on;
 $('touchSprint').setAttribute('aria-pressed',String(on));
}
const shiftKeys=new Set();
let sneakIntent=null;
 const movingInput=()=>keys.size||touchX!==0||touchY!==0||padX!==0||padY!==0;
 let resetTouch=()=>{},touchInspect=false;
 let channelAbort=false;
 const interruptedKeys=new Set();
 // A press consumes this input, not the first frame of the next gameplay
 // action. Clear both predicted and queued movement before requesting it.
 function interruptChannelFromInput(){
  if(channelAbort)return true;
  if(!mode||!realmActionChannel(me()))return false;
  const handling=me().livestockHandling;
  elementalPress=null;
  channelAbort=true;
  travel.reset();clickPrediction=null;
  earthPress=null;shiftKeys.clear();keys.clear();resetTouch();padX=padY=0;
  padMovementNeedsCenter=true;padGuardNeedsRelease=true;
  cancelBlockTap();guardEpoch++;guardInputs.clear();guardKey=false;$('block').setAttribute('aria-pressed','false');
  rotatingPlacement=null;drag=null;inputClock=performance.now();
  const cancel=handling?{action:'interruptChannel',care:{id:handling.id,serial:handling.serial,until:handling.until}}:{action:'interruptChannel'};
  void action(cancel).finally(()=>{channelAbort=false;hud();});
  return true;
 }
 function sample(now){
 const ms=Math.max(0,Math.min(60,now-inputClock));inputClock=Math.max(now,inputClock);
 if(!mode||!movingInput()||!gameplayControlsFree()||document.hidden||me().hp<=0||me().rest||me().marketStallOpen||ms<=0)return;
 if(realmChannelBlocksMotion(me())||channelAbort){interruptChannelFromInput();return;}
 const onTouch=touchX!==0||touchY!==0,onPad=!onTouch&&!keys.size&&(padX!==0||padY!==0);
 const u=onTouch?touchX:onPad?padX:Number(keys.has('d'))-Number(keys.has('a'));
 const v=onTouch?touchY:onPad?padY:Number(keys.has('s'))-Number(keys.has('w'));
 const analog=onTouch||onPad,touchDirection=analog&&drawingRelief&&!cam.fp?screenShift3d(cam,u,v):null;
 const [x,y]=Number.isInteger(me().boatSeat)?[u,v]:touchDirection?[touchDirection.x,touchDirection.y]:cam.fp?perspectiveAxes(u,v,cam.fp.yaw):keyboardWorldAxes(u,v,drawingRelief&&!cam.commandTopDown);
 const direction=realmMotionVector(x,y);if(!direction)return;
 const travelMs=analog?ms*Math.min(1,Math.hypot(u,v)):ms;
 // Independent look means backing/strafe; the touch stick alone means
 // face the direction of travel, unless a strike is holding its own aim.
 const padFollow=onPad&&!cam.fp&&!padAimLocked&&!padCursorMode;
 if(padFollow)localAim=direction;
 const facing=onTouch?touchFacingBearing(direction,touchStrike?.aim,me().combatCue,s.time,localAim):
  padFollow?direction:aimHero(interpolated.get(me().id)??me());
 const run=(sneakIntent??realmSneaking(s,me()))?'sneak':analog?((onTouch?touchSprint:padSprint)&&(mode==='solo'||s.autoSprintVersion===1)?'auto':false):shiftKeys.size>0&&(mode==='solo'||s.sprintVersion===1);
 if(mode==='solo'){
  const p=me(),ox=p.x,oy=p.y;p.goal=null;replayRealmMotion(s,p,[[...direction,travelMs,run,facing]]);
  if(onTouch)touchHeading=touchTravelBearing(touchHeading,p.x-ox,p.y-oy);
  snapPanOnMove(ox,oy,p);return;
 }
 if(clickPrediction){localPose={...clickPrediction};clickPrediction=null;correction=null;}
 localPose??={...me()};
 const accepted=travel.buffer(...direction,travelMs,run,s.directionalStride===1?facing:null);if(!accepted)return;
 localPose.specialPicks=me().specialPicks;localPose.subclassBuffs=me().subclassBuffs;localPose.subclassBlindUntil=me().subclassBlindUntil;localPose.elementalStatuses=me().elementalStatuses;localPose.stunnedUntil=me().stunnedUntil;localPose.lastHurt=me().lastHurt;localPose.armor=me().armor;localPose.gearEquipped=me().gearEquipped;localPose.gearItems=me().gearItems;localPose.stats=me().stats;localPose.buffs=me().buffs;localPose.guardHeld=guardKey&&me().stamina>0;
 const ox=localPose.x,oy=localPose.y;
 replayRealmMotion(s,localPose,[[...direction,accepted,run,facing]]);
 const dx=localPose.x-ox,dy=localPose.y-oy,step=Math.hypot(dx,dy);
 if(onTouch)touchHeading=touchTravelBearing(touchHeading,dx,dy);
 if(step>1e-6){
  strideX+=dx;strideY+=dy;lastVisualStride={x:dx/step,y:dy/step,at:now};
 }
 snapPanOnMove(ox,oy,localPose);
}
function snapPanOnMove(ox,oy,pose){
 if(!pan||Math.hypot(pose.x-ox,pose.y-oy)<1e-6)return;
 // Reattach to real movement, not a locked key, a server correction or a
 // bump against an impassable wall. Aim is recalculated on the new view.
 pan=false;drag=null;cam.x=pose.x;cam.y=pose.y;
 if(drawingRelief)cam.h3=reliefCenter(s,cam,pose);
}
function updateMouseAim(e){
 if(commandCamera||commandTransition)return;
 if(cam.fp)return;
 if(e.pointerType!=='touch'&&!e.sourceCapabilities?.firesTouchEvents){releaseTouchFacing();pointer={x:e.clientX,y:e.clientY};}
}
function canvasPoint(e){
 const box=canvas.getBoundingClientRect();
 return {x:(e.x-box.left)*cam.w/Math.max(1,box.width),y:(e.y-box.top)*cam.h/Math.max(1,box.height)};
}
function aimHero(hero,relief=drawingRelief){
 if(commandCamera||commandTransition)return null;
 if(cam.fp)return [Math.cos(cam.fp.yaw),Math.sin(cam.fp.yaw)];
 if(touchOwnsFacing)return touchFacingBearing(touchHeading,touchStrike?.aim,me().combatCue,s.time,localAim);
 if(mode&&!document.hidden&&gameplayControlsFree()&&me().hp>0&&pointer&&!drag?.travel){
  const {x,y}=canvasPoint(pointer);
  if(x>=0&&y>=0&&x<=cam.w&&y<=cam.h){
   const dir=pointerWorldAim(cam,hero,relief?realmVisualHeight(s,hero,.56):0,x,y,relief);
   if(dir)localAim=dir;
  }
 }
 return localAim;
}
// Aiming is separate from gameplay inputs: camera drags and HUD focus do
// not cast, cancel, or steer an active spell into whatever overlay is open.
function elementalCursorAim(){
 if(!mode||document.hidden||!gameplayControlsFree()||quickOpen()||drag?.travel||placing)return null;
 if(cam.fp)return {castAim:{dir:aimHero(me())}};
 if(touchOwnsFacing||padOwnsCursor||padAimLocked||elementalPress?.from==='pad'||!pointer)return null;
 const pt=screen({clientX:pointer.x,clientY:pointer.y});
 if(pt.px<0||pt.py<0||pt.px>cam.w||pt.py>cam.h||!Number.isFinite(pt.x+pt.y))return null;
 return {castAim:{x:pt.x,y:pt.y},px:pt.px,py:pt.py};
}
let elementalAimStamp=null,elementalAimPending=false;
function paintElementalAim(p,v,t,clean,sample){
 const channel=p.elementalChannel;
 if(!channel){elementalAimStamp=null;return;}
 if(!sample)return;
 const point=sample.castAim,values=point.dir??[point.x,point.y],old=elementalAimStamp;
 // Aimed release samples again at key-up. These bounded updates let written
 // spells and exhausted channels release toward the last live cursor too.
 if((!old||old.id!==channel.id||old.actor!==p.id||t-old.at>=120&&Math.hypot(old.a-values[0],old.b-values[1])>(point.dir?.length ? .01 : .07))&&!elementalAimPending){
  elementalAimStamp={id:channel.id,actor:p.id,at:t,a:values[0],b:values[1]};
  const input={action:'elemental',op:'aim',channel:channel.id,castAim:point};
  if(mode==='solo')applyRealm(s,role,input);
  else if(net){elementalAimPending=true;void net.send(input,true).catch(()=>{}).finally(()=>{elementalAimPending=false;});}
 }
 if(clean||sample.px==null)return;
 const ax=point.x-v.x,ay=point.y-v.y,len=Math.hypot(ax,ay);
 if(len<.05)return;
 const safe=Math.min(1,26/len);
 const q=safe===1?{x:sample.px,y:sample.py}:mapPoint(v.x+ax*safe,v.y+ay*safe);
 if(!Number.isFinite(q.x+q.y)||q.x<0||q.x>cam.w||q.y<0||q.y>cam.h)return;
 const x=q.x,y=q.y,r=10*cam.w/Math.max(1,canvas.clientWidth);
 ctx.save();ctx.lineWidth=1.5;
 ctx.strokeStyle=channel.defensive?'#a7dcff':'#f2cc87';ctx.shadowBlur=4;ctx.shadowColor='#171106';
 ctx.beginPath();ctx.arc(x,y,r*.70,0,Math.PI*2);
 for(let i=0;i<4;i++){const angle=i*Math.PI/2,dx=Math.cos(angle),dy=Math.sin(angle);ctx.moveTo(x+dx*r*.91,y+dy*r*.91);ctx.lineTo(x+dx*r*1.35,y+dy*r*1.35);}
 ctx.stroke();ctx.restore();
}
function pendingAim(){
 if(commandCamera||commandTransition)return null;
 const p=me();
 const aim=touchOwnsFacing?aimHero(p):localAim;
 if(!aim||p.hp<=0||realmActionChannel(p))return null;
 return !p.mouseFacing||Math.hypot(aim[0]-p.aimX,aim[1]-p.aimY)>.025?aim:null;
}
function blockInput(source,on){
 if(on&&(!mode||!gameplayControlsFree()||s.combatRules!==2||me().hp<=0||realmIsSoul(me())))return;
 if(on&&cancelRangedMouse())return;
 if(mode&&spellMediaUI?.isEquipped('spellDeck')){
  // With a deck in hand Block queues one selected card, not sustained guard.
  // Mobile Block toggles normally; deck taps deliberately leave it untoggled.
  if(on){
   if(source!=='touch-block'&&guardInputs.has(source))return;
   if(source!=='touch-block')guardInputs.add(source);
   spellMediaUI.queueSelected();
  }else guardInputs.delete(source);
  if(guardKey){
   guardKey=false;guardEpoch++;$('block').setAttribute('aria-pressed','false');
   void action({action:'guard',held:false},true);
  }
  return;
 }
 if(on){guardInputs.add(source);}else guardInputs.delete(source);
 const held=guardInputs.size>0;
 if(held===guardKey)return;
 guardKey=held;
 const change=++guardEpoch;
 $('block').setAttribute('aria-pressed',String(held));
 let lightOnly=false;
 if(mode)action({action:'guard',held},!held,r=>{
  lightOnly=r?.lightOnly===true||r?.guardRaised===false;
  if(r?.attackCancelled){combatPresentation.clear();touchStrike=null;}
 }).then(ok=>{
  if((!ok||lightOnly)&&held&&guardKey&&change===guardEpoch){cancelBlockTap();guardEpoch++;guardInputs.clear();guardKey=false;$('block').setAttribute('aria-pressed','false');}
 });
}
function clearTouchBlock(){
 cancelBlockTap();
 if(guardInputs.has('touch-block'))blockInput('touch-block',false);
}
let heldAttack=null,heldAttackPending=false;
// All physical ranged attack controls share the same press/hold/release
// transaction. Local progress is presentation; the realm owns draw time.
let rangedMouseHold=null,rangedMouseReadout=null,rangedSerial=0,rangedButtonClickUntil=0,rangedButtonPointer=null,rangedButtonKey=false;
const canceledArcheryPointers=new Set();let rangedReleasePending=null,archeryReticle=null;
function rangedMouseHero(){
 if(!mode||s.combatRules!==2||placing||guardKey||commandCamera||layoutEditor.active()||
    document.hidden||!gameplayControlsFree())return null;
 const p=me();
 if(!p||!['bow','crossbow'].includes(p.weapon)||p.elementalMode||spellMediaUI?.isEquipped()||p.hp<=0||p.rest||p.rescue||p.ghost||p.guardHeld||
    p.carryIce||p.bodyCarry||p.carryingPlayerRole||realmIsSoul(p)||realmActionChannel(p)||
    Object.values(s.ballistae??{}).some(b=>b.role===p.role&&b.aim&&distance(p,b)<1.4))return null;
 return p;
}
function archeryAimSample(eye){
 const fallback=aimHero(eye)??[eye.aimX??1,eye.aimY??0];
 if(cam.fp)return {aim:fallback,px:cam.w*.5,py:cam.h*.5};
 if(!touchOwnsFacing&&!padOwnsCursor&&!padAimLocked&&pointer){
  const pt=screen({clientX:pointer.x,clientY:pointer.y}),dx=pt.x-eye.x,dy=pt.y-eye.y,len=Math.hypot(dx,dy);
  if(len>.025&&pt.px>=0&&pt.py>=0&&pt.px<=cam.w&&pt.py<=cam.h&&Number.isFinite(len))return {aim:[dx/len,dy/len],px:pt.px,py:pt.py};
 }
 const q=mapPoint(eye.x+fallback[0]*6,eye.y+fallback[1]*6);
 return {aim:fallback,px:q.x,py:q.y};
}
function paintArcheryReticle(p,v,clean){
 if(!rangedMouseHold||clean||!rangedMouseHero()){
  if(archeryReticle)archeryReticle.hidden=true;return;
 }
 const q=archeryAimSample(v);
 if(!Number.isFinite(q.px+q.py)||q.px<0||q.py<0||q.px>cam.w||q.py>cam.h){if(archeryReticle)archeryReticle.hidden=true;return;}
 if(!archeryReticle){
  const el=document.createElement('div');el.id='archeryReticle';el.setAttribute('aria-hidden','true');
  el.style.cssText='position:absolute;width:19px;height:19px;transform:translate(-50%,-50%);border:1.6px solid #ffdea2;border-radius:50%;box-shadow:0 0 5px #1d1306;pointer-events:none;z-index:10;background:linear-gradient(#ffdea2,#ffdea2) center/2px 2px no-repeat';
  for(let i=0;i<4;i++){const tick=document.createElement('i');tick.style.cssText='position:absolute;left:50%;top:50%;width:1.5px;height:5px;background:#ffdea2;transform:rotate('+i*90+'deg) translate(-50%,-14px);transform-origin:0 0';el.append(tick);}
  canvas.parentElement.append(el);archeryReticle=el;
 }
 archeryReticle.hidden=false;archeryReticle.style.left=(canvas.offsetLeft+q.px/cam.w*canvas.clientWidth)+'px';archeryReticle.style.top=(canvas.offsetTop+q.py/cam.h*canvas.clientHeight)+'px';
 archeryReticle.dataset.aim=q.aim.map(n=>n.toFixed(4)).join(',');
}
function rangedMouseUpdate(now=performance.now()){
 const h=rangedMouseHold;
 if(!h){if(rangedMouseReadout)rangedMouseReadout.hidden=true;if(archeryReticle)archeryReticle.hidden=true;return;}
 if(h.lastReadout&&now-h.lastReadout<60)return;
 h.lastReadout=now;
 if(!rangedMouseReadout){
  const el=document.createElement('div');el.id='archeryDrawReadout';
  el.setAttribute('role','status');
  el.style.cssText='position:fixed;z-index:20;top:16%;left:50%;transform:translateX(-50%);background:#171e25e8;color:#ffe7ba;border:1px solid #a7885d;padding:7px 12px;border-radius:5px;pointer-events:none;font:600 13px system-ui;width:min(340px,85vw);text-align:center';
  const caption=document.createElement('span'),meter=document.createElement('progress');
  meter.max=100;meter.value=0;meter.setAttribute('aria-label','Draw strength');meter.style.cssText='width:100%;height:10px;display:block;margin-top:5px;accent-color:#d9b672';
  el.append(caption,meter);document.body.append(el);rangedMouseReadout=el;
 }
 const p=me(),record=p?.archeryDraw,seconds=record?.token===h.token?Math.max(0,(s.time-record.started)/REALM_PLAY_RATE):Math.max(0,(now-h.at)/1000);
 const profile=realmArcheryDrawProfile(p,h.weapon,h.waiting?0:seconds),percent=Math.round(profile.charge*100);
 rangedMouseReadout.hidden=false;rangedMouseReadout.dataset.charge=String(percent);
 rangedMouseReadout.firstChild.textContent=(h.waiting?'Nocking arrow…':percent===100?'Full draw':'Draw '+percent+'%')+' · Elevation '+(h.height?Math.round(h.height*100)+'%':'Direct')+' · Block cancels';
 rangedMouseReadout.lastChild.value=percent;
}
function cancelRangedMouse(){
 const h=rangedMouseHold,pending=rangedReleasePending;
 if(pending){
  rangedReleasePending=null;
  for(let q=pending;q;q=q.previous){
   const release=q;release.canceled=true;
   if(mode&&role===release.role&&thoughtSession===release.session)void release.promise.then(()=>{
    if(mode&&role===release.role&&thoughtSession===release.session)return action({action:'archeryDraw',op:'cancel',token:release.token},true);
   });
  }
 }
 if(!h)return !!pending;
 rangedMouseHold=null;h.canceled=true;rangedMouseUpdate();
 if(h.from==='button'||h.from==='mobileBow'){
  if(rangedButtonPointer!==null){if(canceledArcheryPointers.size>=8)canceledArcheryPointers.clear();canceledArcheryPointers.add(rangedButtonPointer);}
  rangedButtonPointer=null;rangedButtonClickUntil=performance.now()+1000;
 }
 if(h.from==='buttonKey'){rangedButtonKey=false;rangedButtonClickUntil=performance.now()+1000;}

 if(h.from==='mouse')drag=null;
 if(mode&&role===h.role&&me()?.id===h.id)void h.started.then(ok=>{
  if(ok&&mode&&role===h.role&&me()?.id===h.id&&thoughtSession===h.session)void action({action:'archeryDraw',op:'cancel',token:h.token},true);
 });
 return true;
}
function beginArcheryHold(from,extra={}){
 const p=rangedMouseHero();if(!p)return false;
 if(rangedMouseHold)return true;
 heldAttack=null;
 const h={from,id:p.id,role,life:p.life,weapon:p.weapon,gear:p.gearEquipped?.weapon??null,session:thoughtSession,
  token:'draw-'+Date.now().toString(36)+'-'+(++rangedSerial).toString(36),at:performance.now(),height:0,adjusted:false,...extra};
 rangedMouseHold=h;
 const previous=h.previous=rangedReleasePending;
 h.started=(async()=>{
  if(previous){
   h.waiting=true;await previous.promise;
   const deadline=performance.now()+2000;
   while(!h.canceled&&mode&&thoughtSession===h.session&&previous.queued&&me()?.archeryDraw?.token===previous.token&&performance.now()<deadline)await new Promise(r=>setTimeout(r,30));
   h.waiting=false;h.at=performance.now();
  }
  if(h.canceled||!mode||thoughtSession!==h.session)return false;
  return action({action:'archeryDraw',op:'start',token:h.token,aim:archeryAimSample(me()).aim},false);
 })().then(ok=>{
  if(!ok&&rangedMouseHold===h){rangedMouseHold=null;rangedMouseUpdate();}
  return ok;
 });
 rangedMouseUpdate();return true;
}
function finishArcheryHold(from){
 const h=rangedMouseHold;if(!h||h.from!==from)return false;
 const p=rangedMouseHero();
 if(!p||p.id!==h.id||p.life!==h.life||p.weapon!==h.weapon||(p.gearEquipped?.weapon??null)!==h.gear){cancelRangedMouse();return true;}
 rangedMouseHold=null;rangedMouseUpdate();
 const {eye}=lookingAround(),{aim}=archeryAimSample(eye);
 const pending={token:h.token,role:h.role,session:h.session,canceled:false,queued:false,promise:null,previous:h.previous};
 rangedReleasePending=pending;
 pending.promise=h.started.then(ok=>{
  if(ok&&!h.canceled&&!pending.canceled&&mode&&role===h.role&&me()?.id===h.id&&thoughtSession===h.session)return action({action:'archeryDraw',op:'release',token:h.token,aim,shotHeight:h.height},false,r=>{pending.queued=!!r?.archeryQueued;});
  return false;
 }).finally(()=>{if(!pending.queued&&rangedReleasePending===pending)rangedReleasePending=null;});
 return true;
}
function beginRangedMouse(e){
 if(!rangedMouseHero()||e.button!==0||e.altKey||e.ctrlKey||e.metaKey||e.shiftKey||e.sourceCapabilities?.firesTouchEvents||touchInspect)return false;
 const picked=cam.fp?null:targetAt(screen(e));
 if(!picked&&continuesWorldClick(e))return false;
 return beginArcheryHold('mouse',{enemy:cam.fp||picked?.sel==='enemy'});
}
function adjustRangedMouse(e){
 const h=rangedMouseHold,p=rangedMouseHero();
 if(!h)return false;
 if(!p||h.id!==p.id||h.life!==p.life||h.weapon!==p.weapon){cancelRangedMouse();return false;}
 if(e.deltaY){
  h.adjusted=true;h.height=Math.min(1,Math.max(0,h.height+Math.sign(-e.deltaY)*.05));
  h.lastReadout=0;rangedMouseUpdate();
 }
 return true;
}
function releaseRangedMouse(e){
 const h=rangedMouseHold;
 if(e.button!==0||h?.from!=='mouse')return false;
 // A short non-target map click remains selection/inspection; a genuine
 // enemy/held/trajectory-adjusted attack is always released once.
 if(!h.enemy&&!h.adjusted&&performance.now()-h.at<160){const press=drag;cancelRangedMouse();drag=press;return false;}
 drag=null;forgetWorldClick();updateMouseAim(e);return finishArcheryHold('mouse');
}

function stopMotion(){
 cancelRangedMouse();heldAttack=null;
 rotatingPlacement=null;
 if(movingInput()){if(!realmChannelBlocksMotion(me()))sample(performance.now());if(mode==='live')travel.stop();}
 if(mode==='solo')stopRealmStride(me());
 earthPress=null;shiftKeys.clear();resetTouch();keys.clear();padX=padY=0;inputClock=performance.now();
 clearTouchBlock();
 blockInput('key',false);blockInput('mouse',false);blockInput('button',false);blockInput('gamepad',false);drag=null;
}
function presentNewLife(){
 cancelRangedMouse();heldAttack=null;
 privateThoughts.clear();
 if(me()?.livingId&&(me().life??0)>0)roster.bury(me().livingId,me().life-1);
 if(mode)queueMicrotask(()=>void saveLiving(false,true));
 sneakIntent=null; releaseTouchFacing();
 setTouchSprint(false);padOwnsCursor=false;padSprint=false;padAimLocked=false;padCursorMode=false;padCursor=null;
 const p=me();
 localPose={...p};correction=null;strideX=strideY=0;lastVisualStride=null;clickPrediction=null;pan=false;drag=null;
 selected=null;placing=null;army=null;interpolated.delete(p.id);
 // Do not reconcile movement or a buffered swing from the previous body.
 travel.reset();combatPresentation.clear();earthPress=null;shiftKeys.clear();keys.clear();resetTouch();
 cancelBlockTap();guardEpoch++;guardInputs.clear();guardKey=false;$('block').setAttribute('aria-pressed','false');
 cam.x=p.x;cam.y=p.y;if(drawingRelief)cam.h3=reliefCenter(s,cam,p);
}
function snapDeveloperArrival(p){
 heldAttack=null;earthPress=null;shiftKeys.clear();keys.clear();resetTouch();padX=padY=0;
 padMovementNeedsCenter=true;inputClock=performance.now();
 travel.reset();combatPresentation.clear();interpolated.delete(p.id);
 localPose={...p};correction=null;clickPrediction=null;strideX=strideY=0;lastVisualStride=null;
 selected=null;placing=null;cursor=null;placementPreview=null;rotatingPlacement=null;pan=false;drag=null;
 cam.x=p.x;cam.y=p.y;if(drawingRelief)cam.h3=reliefCenter(s,cam,p);
}
function action(a,quiet=false,capture=null){
 const uiPoint=!quiet?interfaceFeedback.current():null;
 const actionError=message=>interfaceFeedback.show(message,uiPoint);
 const soulMark=mode?(me().clearanceMove??0):0;
 const noteOwner=mode?thoughtOwner(me()):null,fromMode=mode,fromKey=key,fromSession=thoughtSession,fromPane=dialogContext;
 if(!mode){if(!quiet&&!actionError('Start or continue a realm first.'))hint('Start or continue a realm first.');return Promise.resolve(false);}
 if(mode==='solo'&&!soloTools.unlocked()&&(/^(?:partySoul|partyStock$|partyGameplay$|partyFreePlay$|partyGhost$|partyEvent$|partyMovePlayer$)/.test(a.action)||
  a.action==='realmOptions'&&a.settings&&Object.hasOwn(a.settings,'fogRadius')))return Promise.resolve(false);
 if(a.action!=='interruptChannel'&&!(me().elementalChannel&&isElementalEquipmentAction(a.action,a))&&realmChannelActionAttempt(a.action,a,me())&&(realmActionChannel(me())||channelAbort)){
  interruptChannelFromInput();return Promise.resolve(false);
 }
 return (async()=>{
  let feedback=null,strike=null,res;
  try{
   const gathered=tutorialGatheredItem(a);
   if(mode==='solo'){
    enableDirector(s);
    setRealmFacing(me(),a.aim??aimHero(me()));
    if(a.action==='partyMovePlayer'){
     res=realmHostMovePlayer(s,role,a.targetRole,a.x,a.y);
     if(res.ok){snapDeveloperArrival(me());put(KEY,s);}
    }else if(a.action==='partyGameplay')res=soloGameplayAction(a);
    else if(a.action==='partyStock')res=realmEditStock(s,role,a);
    else if(a.action==='realmOptions')res=setRealmOptions(s,a.settings);
    else if(a.action==='partyFreePlay'){res=setRealmFreePlay(s,a.enabled);if(res.ok)put(KEY,s);}
    else if(a.action==='partyGhost'){
     if(me().rescue||me().soulForm||me().hp<=0)res={ok:false,message:'Return to a healthy body before using invisibility.'};
     else{me().ghost=!me().ghost;res={ok:true,message:me().ghost?'Invisibility enabled.':'Invisibility disabled.'};}
    }
    else if(a.action==='partySoulCreate')res=realmSoulAdmin(s,role,{type:'soulCreateVessel',id:a.id,x:a.x,y:a.y,...(a.profile?{profile:a.profile,savedAt:a.savedAt}:null)});
    else if(a.action==='partySoulRemove')res=realmSoulAdmin(s,role,{type:'soulRemoveVessel',id:a.id});
    else if(a.action==='partySoulSwap')res=realmSoulAdmin(s,role,{type:'soulSwap',role:a.targetRole,target:a.target});
    else if(a.action==='partyEvent'&&a.mode==='direct')res=realmCustomEvent(s,me(),a.kind,a.town,a.rival);
    else if(['chat','speak','parley','dmMode'].includes(a.action))res={ok:false,message:'Use the conversation choices in a local realm.'};
    else res=applyRealm(s,role,a);
    if(a.action==='succession'&&res?.ok){presentNewLife();put(KEY,s);}
   }
   else{
    const mark=performance.now();
    sample(mark);
    const aim=a.aim??aimHero(localPose??interpolated.get(me().id)??me());
    if(aim)a={...a,aim};
    if(!me().rest&&!me().marketStallOpen&&(['attack','spell'].includes(a.action)||a.action==='ability'&&a.stat==='strength')){
     if(combatPresentation.busy()&&a.comboTap!==true)return false;
     const p=me(),actor={...p,...(localPose?{x:localPose.x,y:localPose.y,aimX:localPose.aimX??p.aimX,aimY:localPose.aimY??p.aimY,face:localPose.face??p.face,inside:localPose.inside,houseHeight:localPose.houseHeight}:{}),guardHeld:guardKey};
     setRealmFacing(actor,aim);
     const cue=previewCombatCue(s,actor,a,s.time+Math.min(.36,Math.max(0,mark-arrival)*.001)*REALM_PLAY_RATE);
     feedback=combatPresentation.begin(cue,mark,p.combatCue);
     if(touchOwnsFacing&&feedback!=null&&['melee','ranged','magic'].includes(cue?.kind))
      touchStrike=strike={aim:[cue.x,cue.y]};
    }
    if(a.action==='move'&&!movingInput()&&!me().rest&&!me().marketStallOpen){
     const visual=interpolated.get(me().id)??me();
     clickPrediction={...me(),...visual,x:visual.x,y:visual.y,goal:{x:a.x,y:a.y},confirmed:false};
    }
    if(a.action==='move')a={...a,moveClearance:me().clearanceMove??0};
    if(uiPoint)interfaceRequests.set(a,uiPoint);
    const v=await net?.send(a,true);
    if(!v?.ok){
     combatPresentation.settle(feedback,false);
     if(!v?.accessRevoked&&uiPoint&&mode===fromMode&&key===fromKey&&fromSession===thoughtSession)
      actionError(v?.error||'Could not reach the realm. Your confirmed progress is still on the server.');
     return false;
    }
    res=v.result??{ok:true};
    combatPresentation.settle(feedback,res.ok,me().combatCue);
   }
   if(res?.ok&&mode==='solo'&&(me().clearanceMove??0)!==soulMark&&(a.action.startsWith('soul')||a.action.startsWith('partySoul')||['possessBody','createHomunculus'].includes(a.spell))){
    stopMotion();interpolated.delete(me().id);localPose={...me()};correction=null;closeTalkOverlay();put(KEY,s);
   }
   if(res?.ok&&(a.action.startsWith('soul')||a.action.startsWith('partySoul')||['possessBody','createHomunculus'].includes(a.spell)))hud(true);
   if(res?.ok&&mode===fromMode&&key===fromKey&&fromSession===thoughtSession){
    soundRealmAction(a,res);
    const supplies=tutorialSupplyActions.has(a.action)&&(firstDay.needs('gather-wood')||
      a.action==='carryPack'&&a.mode==='weaveCloth'&&firstDay.needs('weave-cloth'))?realmCraftInventory(s,me()):undefined;
    const equippedGearId=a.action==='gearEquip'&&firstDay.needs('unpack-weapon')?gearEquippedItem(me(),'weapon')?.id:undefined;
    firstDay.mark(...tutorialActionSteps(a,res,{gathered,supplies,equippedGearId}));
   }
   if(!quiet&&dialogContext&&dialogContext===fromPane&&mode===fromMode&&key===fromKey&&fromSession===thoughtSession)
    dialogContext.conversation=res?.conversation??null;
   capture?.(res);
   if(!quiet&&res?.message&&!res.careSettled){
    const shown=(!res.ok&&mode===fromMode&&key===fromKey&&fromSession===thoughtSession)&&actionError(res.message);
    if(!shown&&realmEnvironmentThought(a.action)){
     if(mode===fromMode&&key===fromKey&&fromSession===thoughtSession&&noteOwner===thoughtOwner(me()))thoughtNote(res.message);
    }else if(!shown)hint(res.message);
    if(!shown&&scripted()&&dialogContext){dialogContext.line=res.message;dialogContext.error=!res.ok;body();}
   }
   if(mode==='solo'&&res?.ok&&!['stop','move','guard','keepSpeak'].includes(a.action)&&$('dialog').open)put(KEY,s);
   return !!res?.ok;
  }catch(error){
   // If care already started or ended, a later HUD/save presentation error
   // cannot undo it. The authority's terminal result still owns the notice.
   if(res?.carePending||res?.careSettled){
    console.warn('Could not present animal handling.',error);
    if(!quiet&&res.carePending&&res.message)hint(res.message);
    return !!res.ok;
   }
   combatPresentation.settle(feedback,false);
   if(!quiet){
    const message=mode==='solo'?'The local action could not be completed.':'Could not reach the realm. Your confirmed progress is still on the server.';
    if(!actionError(message))hint(message);
   }
   return false;
  }
  finally{if(strike&&touchStrike===strike)touchStrike=null;}
 })();
}
async function refreshBackupStatus(){
 if(!ON_HOST||connectionBusy||dialogContext?.which!=='connections')return;
 const pane=dialogContext;
 try{
  const r=await fetch('/api/local-settings',{cache:'no-store',signal:AbortSignal.timeout(5000)}),v=await r.json();
  if(!r.ok||!v.ok)throw Error(v.error);
  connectionStatus=v;connectionError='';
 }catch{connectionError='Could not read host settings. Your local saves are still available.';}
 if(dialogContext!==pane||pane.which!=='connections')return;
 // Do not destroy a draft form while an upload is finishing.
 const draft=$('githubBackupForm');
 if(draft?.elements.token.value||draft&&draft.elements.repository.value!==draft.elements.repository.defaultValue||
    $('transferStageForm')?.elements.file.files.length||$('transferStageForm')?.elements.fingerprint.value){
  if($('backupResult'))$('backupResult').textContent=backupReadout();
  return;
 }
 body();
 if(connectionStatus?.saving)setTimeout(refreshBackupStatus,1800);
}
function backupReadout(){
 const v=connectionStatus;
 if(connectionError)return connectionError;
 if(!v)return 'Checking backup settings…';
 if(v.saving)return 'Uploading checkpoints…';
 if(!v.configured)return 'Not connected. Saves stay local.';
 if(!v.last)return 'Connected. Choose Back up now to check the first upload.';
 return v.last.ok?'Last backup: '+new Date(v.last.at).toLocaleString()+' · '+v.last.written+' uploaded, '+v.last.unchanged+' unchanged.':v.last.message;
}
async function localSettings(path,payload){
 const pane=dialogContext;
 if(connectionBusy||!ON_HOST||pane?.which!==(path==='/api/local-stage'?'load':'connections'))return;
 connectionBusy=true;pane.line='';body();
 try{
  const r=await fetch(path,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(payload),signal:AbortSignal.timeout(17000)}),v=await r.json();
  if(!r.ok||!v.ok)throw Error(v.error??'The game could not finish the request.');
  if(path==='/api/local-settings')connectionStatus=v;
  pane.transferCode=v.code??pane.transferCode;
  pane.line=v.code?(v.kind==='world'?'World':'Hero')+' transfer ready. Give the player the private code below.':
   payload.action==='connect'?'Private repository connected. Choose Back up now to verify the upload.':
   payload.action==='disconnect'?'Backups disconnected. Existing local and GitHub saves were not deleted.':'Backup started. Keep the host open until it finishes.';
  pane.error=false;connectionError='';
 }catch(err){pane.line=err.name==='TimeoutError'?'The request timed out. Check the connection status before retrying.':err.message;pane.error=true;}
 finally{
  connectionBusy=false;
  if(dialogContext===pane){body();if(connectionStatus?.saving)setTimeout(refreshBackupStatus,1200);}
 }
}
function connectionsPanel(){
 if(OFFLINE)return '<p>This browser preview does not host multiplayer or connect to GitHub backups.</p>';
 if(!ON_HOST)return '<p>Only the person running the game on this PC can change GitHub settings or stage incoming transfers. On the host PC, open the localhost game address.</p>';
 const v=connectionStatus,d=connectionBusy?' disabled':'';
 return '<h3>Private GitHub backups</h3><p>Back up realms created with <b>Host a local realm</b>. This is an optional one-way backup, not a restore or a sync between players. Browser-only solo saves are separate.</p>'+
  '<details><summary>First time using GitHub?</summary><ol><li><a href="https://github.com/new" target="_blank" rel="noopener noreferrer">Create a repository</a>. Choose <b>Private</b>, enable <b>Add README</b>, and copy its web address.</li>'+
  '<li><a href="https://github.com/settings/personal-access-tokens/new" target="_blank" rel="noopener noreferrer">Create a fine-grained token</a>. Select only that repository, give <b>Contents</b> Read and write access, and set an expiration.</li>'+
  '<li>Paste the address and token below. After connecting, choose <b>Back up now</b> to test an upload. Keep the token private.</li></ol></details>'+
  '<p id="backupResult" class="dim" role="status">'+esc(backupReadout())+'</p>'+
  '<form id="githubBackupForm" class="connection-form" autocomplete="off"><fieldset'+d+'><legend>Connect or replace GitHub credentials</legend>'+
  '<label>Private repository <input name="repository" required maxlength="220" placeholder="https://github.com/you/realm-saves" value="'+esc(v?.repository??'')+'"></label>'+
  '<label>Access token <input name="token" type="password" required autocomplete="new-password" maxlength="512"></label>'+
  '<button class="prim" type="submit">Connect private repository</button></fieldset></form>'+
  '<p class="dim">The token is stored on the host PC, not in your browser save or transfers. Backups run every 10 minutes while the host is open.</p>'+
  (v?.configured?'<button data-act="backupSync"'+(v.saving||connectionBusy?' disabled':'')+'>Back up now</button> <button data-act="backupDisconnect"'+(v.saving||connectionBusy?' disabled':'')+'>Disconnect GitHub</button> ':'')+
  button('Refresh status',{act:'backupRefresh'});
}
function transferStagePanel(){
 const d=connectionBusy?' disabled':'';
 return '<h3>Multiplayer transfers</h3><p>Verify the sender fingerprint with someone you trust. Choose the signed hero or charted-world file they sent, then send them the resulting private code to use with your invite.</p>'+
  '<form id="transferStageForm" class="connection-form"><fieldset'+d+'><legend>Prepare an incoming transfer</legend><label>Signed transfer <input name="file" type="file" accept=".json,application/json" required></label>'+
  '<label>Verified sender fingerprint <input name="fingerprint" required pattern="[a-f0-9A-F]{64}" maxlength="64" spellcheck="false"></label><button type="submit">Prepare transfer</button></fieldset></form>'+
  (dialogContext.transferCode?'<p><label>Private transfer code <input readonly value="'+esc(dialogContext.transferCode)+'"></label></p>':'');
}
let hubResult=null;
async function fetchHub(force=false){
 if(!SELF||!mode||role!==2||!s.director?.hub?.enabled||catalogBusy||!force&&document.hidden)return;
 const world=s,k=key,saveMode=mode;
 if(mode==='live'&&!k)return;
 catalogBusy=true;hubResult=null;if(['party','connections'].includes(dialogContext?.which))body();
 try{
  const client=mode==='solo';
  const r=await fetch(client?'/api/local-hub':'/api/campaign-source',{method:'POST',credentials:'same-origin',cache:'no-store',
   headers:{'Content-Type':'application/json'},body:JSON.stringify(client?{optIn:true}:{key:k,force}),signal:AbortSignal.timeout(9500)});
  const a=await r.json();if(k!==key||saveMode!==mode||client&&s!==world)return;
  if(!s.director?.hub?.enabled)return;
  if(client&&a.ok){
   const pack=validateHubQuests(a.pack);
   if(!pack)throw Error('Malformed quest pack.');
   const h=s.director.hub,changed=JSON.stringify(h.pack)!==JSON.stringify(pack);h.pack=pack;
   if(changed)h.importedAt=Date.now();
   delete h.error;
   if(a.catalog||a.conversations)s.director.catalog={...s.director.catalog,...a.catalog,...(a.conversations?{conversations:a.conversations}:{})};
   put(KEY,s);
  }
  hubResult=a.ok?{ok:!a.error,message:a.error??'Quest pack checked.'}:{ok:false,message:a.error??'Could not check the Ashen Hub.'};
  if(force)hint(hubResult.message);
 }catch{
  hubResult={ok:false,message:'The Ashen Hub is unreachable. Your previous quests are unchanged.'};
  if(force)hint(hubResult.message);
 }finally{catalogBusy=false;if(['party','connections'].includes(dialogContext?.which))body();}
}
async function hubPreference(enabled){
 if(!SELF||!mode||role!==2)return;
 let ok;
 if(mode==='solo'){
  (s.director.hub??={}).enabled=enabled;put(KEY,s);ok=true;
 }else ok=await action({action:'hubPreference',enabled},true);
 if(!ok){hint('Could not save the host’s Hub setting.');return;}
 hubResult=null;body();if(enabled)await fetchHub(true);
}
function hubSettings(){
 const h=s.director?.hub??{},pack=h.pack;
 const status=catalogBusy?'Checking GitHub…':typeof h.error==='string'&&h.enabled?h.error:hubResult?.message??'';
 return '<hr><h3>Public Ashen Hub</h3><p>Opt in to pull new quests and compatible campaign content from the public GitHub hub. No save data is sent and no programs are downloaded. Accepted and offered quests stay in your journal.</p>'+
  '<p><b>'+ (h.enabled?'Automatic checks on':'Automatic checks off')+'</b>'+
  (pack?' · '+pack.quests.length+' downloaded quests · '+esc(pack.revision):' · No pack downloaded yet')+'</p>'+
  button(h.enabled?'Turn off Ashen Hub':'Enable Ashen Hub updates',{act:'hubSetting',enabled:h.enabled?'no':'yes'})+' '+
  (h.enabled?'<button data-act="hubSync"'+(catalogBusy?' disabled':'')+'>Pull updated quests now</button>':'')+
  (status?'<p class="dim" role="status">'+esc(status)+'</p>':'')+
  '<p><a href="'+ASHEN_REPOSITORY+'/tree/main/campaign/hub" target="_blank" rel="noopener noreferrer">View the public quest catalog</a></p>';
}
async function fetchCatalog(){
 if(SELF)return fetchHub();
 if(mode!=='live'||role!==2||!key||catalogBusy||document.hidden)return;
 catalogBusy=true;const k=key;
 try{
  const r=await fetch('/api/campaign-source',{method:'POST',credentials:'same-origin',cache:'no-store',headers:{'Content-Type':'application/json'},
   body:JSON.stringify({key:k}),signal:AbortSignal.timeout(9000)});
  const a=await r.json();if(k!==key)return;
  catalogLine=a.ok?'GitHub story pack '+a.revision:'Kept existing rules · '+(a.stale?'GitHub last known '+a.stale:a.error??'GitHub unavailable');
 }catch{catalogLine='Kept existing rules · GitHub could not be reached';}finally{catalogBusy=false;}
}
if(!OFFLINE)setInterval(fetchCatalog,180000);
function prepareSoloRules(s){
 migrateLegacyRealmFood(s);
 enableCivicDefense(s);enableNomadLifecycle(s);enableSharedFootPace(s);s.nomadItineraryVersion=1;s.battlefieldRecoveryVersion=1;s.townFoundationsVersion=1;s.handcartWalkVersion=1;s.defensiveHandsVersion=1;s.meadowClusters=1;enableResidentWellbeing(s);enableTownShifts(s);enableCaptainTents(s);enableNomadCompanionOrders(s);enablePlayerStalls(s);
 enableSharedNomadTribes(s);
 enableLaborOnlyClaimFlags(s);
 enableRoomArchitecture(s);enableExpandedStorage(s);enableCarryPacks(s);enableStationCrafting(s);enableSlowerClock(s);enableWorldCalendar(s);s.civicTaxVersion=1;enableSettlementAudiences(s);enableBuildingLevels(s);enableSettlementResearch(s);enableRealmSouls(s);enableCharacterFoundations(s);enableEarnedRealmGear(s);enableRealmHands(s);enableStarterTorch(s);enableMinimalStarterKit(s);enableMarketEconomy(s);enableTraderCaravans(s);sealRealmTalents(s);sealRealmAppearances(s);enableRoyalRealms(s);enableDynasty(s);s.localDialogue=true;s.director.radioMode='local';enableHexTerritory(s);enableRealmSight(s);enableRealmHearing(s);enableRealmWorkPacing(s);enableLivingFrontier(s);enableOceanCycle(s);enableHostileFrontier(s);enableGoblinBands(s);enableSteadyWater(s,true,true,true,true,true,true);enableFineSnow(s,true,true);enableSoilHydrology(s);enableFullerWater(s);enableDoubledWater(s);enableRetribution(s);enableHigherConstructionCosts(s);enableRealmArmory(s);enableWarPlanning(s,true);s.warCommandContexts=1;enableBountifulResources(s);enableWildwoodResources(s);enableCargoMass(s);
}
function begin(ready=false){
 impacts.reset(s.impactSerial??0);contactUntil=0;
 enableDirector(s,{combat:true});
 if(mode==='solo'){if(!ready)prepareSoloRules(s);reveal(s,me());}
 if(SELF&&mode==='solo')setTimeout(fetchCatalog,850);
 if(innerWidth<=720&&cam.f<.75)cam.f=.75;
 releaseTouchFacing();setTouchSprint(false);padOwnsCursor=false;padSprint=false;padCursorMode=false;padCursor=null;$('lobby').hidden=true;playLayout();interpolated.clear();footSplashes.clear();resetFootstepOverlay();history=[];arrival=0;averageArrival=SELF?90:145;worldPlayback.reset();soloResidents.reset();travel.reset();combatPresentation.clear();inputClock=performance.now();clickPrediction=null;localPose={...me()};correction=null;strideX=strideY=0;lastVisualStride=null;pan=false;pointer=null;localAim=null;gatherPending=false;cancelBlockTap();guardEpoch++;guardInputs.clear();guardKey=false;$('block').setAttribute('aria-pressed','false');
 cam.x=me().x;cam.y=me().y;cam.f=.64;keys.clear();selected=null;placing=null;army=null;
 canvas.focus({preventScroll:true});hud(true);
}
async function live(code,create=false,join=null,appearance=null,originSelection=null){
 if(OFFLINE||busy)return;busy=true;guestRoom=null;party={};createdPartyLink='';revision=null;$('lobbyStatus').textContent='Connecting…';
 try{
  const v=await request(join??(create?{action:'create',appearance,...characterOriginFields(originSelection),...(SELF&&get(OPTIONS_KEY)?{options:get(OPTIONS_KEY)}:{})}:{key:code,action:'status'}));
  if(!v.ok){$('lobbyStatus').textContent=v.error??'Could not connect.';return;}
  receive(v);mode='live';guestRoom=role>=3?join?.room:null;key=v.key??code;invite=v.invite??(get(LIVE)?.key===key?get(LIVE).invite:null);
  if(guestRoom){
   removePartyFragment();
   const rooms=(get(LIVE+'-guest')??[]).filter(r=>r.room!==guestRoom);
   put(LIVE+'-guest',[{room:guestRoom,seed:s.seed},...rooms].slice(0,12));$('otherSaves').hidden=false;
  }else{
   const previous=get(LIVE),archive=(get(ARCHIVE)??[]).filter(r=>r.key!==key&&r.key!==previous?.key);
   if(previous?.key&&previous.key!==key)archive.unshift(previous);
   put(ARCHIVE,archive.slice(0,20));$('otherSaves').hidden=!(archive.length||get(LIVE+'-guest')?.length);
   put(LIVE,{key,invite,seed:s.seed,gen:s.settlementGen??1});put(KEY+'-last','live');$('resume').hidden=false;
  }
  begin();
  net?.close();
  net=createRealmTransport({request,apply:receive,motion:travel,canPoll:()=>!document.hidden,inCombat:()=>combatPresentation.busy()||combatIsHot(s,role),getAim:pendingAim,hasPeers:()=>active.some(r=>r!==role),getRtt:()=>rtt,local:SELF});
  net.start(key);setTimeout(fetchCatalog,1800);
  if(create)open('party');else if(join?.action==='partyJoin')hint(v.result?.message??'Joined the campaign.');
 }catch{$('lobbyStatus').textContent='The realm service is unavailable.';}
 finally{busy=false;}
}
function removePartyFragment(){if(readPartyInvite(location.hash))window.history.replaceState(null,'',location.pathname+location.search);$('partyJoin').hidden=true;}
$('live').onclick=async e=>{
 if(mode||busy||OFFLINE||originFlowBusy||characterCreator.open)return;
 const result=await chooseOriginHero('host',e.currentTarget,{available:modernHostedOrigins,plain:true});
 if(result)return live(null,true,null,result.choice,result.selection);
};
$('solo').onclick=async e=>{
 if(mode||busy||originFlowBusy||characterCreator.open)return;
 if(get(KEY)&&!confirm('Start fresh and replace the solo save in this browser?'))return;
 const result=await chooseOriginHero('solo',e.currentTarget);if(!result)return;
 const {choice,selection}=result,c=choice.living;
 const draft=createRealm(seed(),CURRENT_REALM_GEN,c?c.profile.appearance:choice.appearance);enableRoomArchitecture(draft);
 enableExpandedStorage(draft);enableStationCrafting(draft);enableCarryPacks(draft,true);
 enableSlowerClock(draft);enableWorldCalendar(draft,true,true);draft.civicTaxVersion=1;enableSettlementAudiences(draft);enableCharacterFoundations(draft,true);enableEarnedRealmGear(draft,true);enableRealmHands(draft,true);enableMarketEconomy(draft);enableTraderCaravans(draft);
 const hero=restoreLivingHero(draft,2,c?.profile??null,c?.id??newLivingId(),heroName(choice.name)||c?.profile?.name||'Wayfarer');
 if(c)hero.life=c.life;draft.biomeEcology=1;enableDirector(draft,{combat:true}).radioMode='local';
 const next=get(OPTIONS_KEY);if(next&&setRealmOptions(draft,next).ok&&!c)applyRealmCreationOptions(draft);
 enableStarterTorch(draft,!c);enableMinimalStarterKit(draft,!c);enableCargoMass(draft);
 prepareSoloRules(draft);
 const origin=selection?applyRealmOrigin(draft,2,selection.kind,{joinTribe:true,livingCopy:!!c}):null;
 if(origin&&!origin.ok){$('lobbyStatus').textContent=origin.message??'That origin could not enter this realm.';return;}
 mode='solo';role=2;s=draft;
 put(KEY,s);put(KEY+'-last',mode);$('resume').hidden=false;begin(true);void saveLiving(false,true);
 if(origin?.message)hint(origin.message);
};
$('resume').onclick=()=>{
 if(originFlowBusy||busy||mode)return;
 const a=get(KEY),b=OFFLINE?null:get(LIVE);
 if(b&&(!a||get(KEY+'-last')==='live'))return live(b.key);
 if(a){mode='solo';role=2;s=a;begin();if(!s.players[2].livingId)void saveLiving(false,true);}
};
let talkSession=null,talkPingAfter=0;
function endTalk(){
 const id=talkSession;talkSession=null;
 if(id&&mode)void action({action:'endSpeak',id},true);
}
const pageTrail=[];
const viewport=canvas.parentElement;
const rtsHud=installRtsCommand({canvas,hotbar:$('abilityBar'),viewport,read:rtsView,actors:rtsActors,targets:rtsTargets,scope:rtsMapScope,leader:()=>me(),worldPosition:rtsWorldPosition,edgeScroll:()=>rtsOverview.edgeScroll(),dispatch:rtsAction,guardPick:guardPickClick,cancelGuardPick,
 project:rtsProjection,unproject:pt=>{const b=canvas.getBoundingClientRect();return screen({clientX:pt.x+b.left,clientY:pt.y+b.top});},
 camera:{pan(dx,dy){panByScreen(dx,dy);},center:centerRtsCamera,zoom(log){const range=zoomRange();if(range>0)cam.f=Math.max(0,Math.min(1,cam.f+log/range));}},
 leave:()=>void leaveRtsMode(),talk:()=>activateTalkOverlay(!!rtsView()?.shoutOnly),advisor:()=>{const n=rtsView()?.advisor;if(n)void talkTo(n);},
 closeOverlay:()=>{if(talkActive){closeTalkOverlay(true);return true;}if($('dialog').open){$('dialog').close();canvas.focus({preventScroll:true});return true;}return false;}});
const rtsOverview=mountRtsOverview({viewport,read:rtsMapFrame,known:rtsMapKnown,tile:rtsMapTile,center:centerRtsCamera,
 movement:(at,options)=>rtsHud.orderGround?.(at,options),zoom,home:()=>centerRtsCamera(me())});
$('rtsOverview').addEventListener('click',e=>{
 const button=e.target.closest?.('button');
 if(button&&!button.disabled)impactAudio.play('paperTurn',.49);
});

const hudSheet=$('dialog');
const characterPages=Object.freeze({pack:'Inventory',crafting:'Crafting',build:'Build',quests:'Quests',special:'SPECIAL',skills:'Skills',spellbook:'Spellbook'});
const isCharacterPage=which=>Object.hasOwn(characterPages,which??'');
let characterStation=null;
const characterTabs=document.createElement('nav');
characterTabs.className='character-bookmarks';characterTabs.setAttribute('role','tablist');
characterTabs.setAttribute('aria-label','Character window');characterTabs.hidden=true;
const characterTabButtons=Object.entries(characterPages).filter(([which])=>which!=='spellbook').map(([which,label])=>{
 const b=document.createElement('button');b.type='button';b.textContent=label;b.dataset.characterTab=which;
 b.setAttribute('role','tab');b.setAttribute('aria-controls','body');
 b.onclick=()=>{if(!layoutEditor.active()&&dialogContext?.which!==which)open(which);};characterTabs.append(b);return b;
});
hudSheet.querySelector('header').append(characterTabs);
characterTabs.addEventListener('keydown',e=>{
 if(!['ArrowLeft','ArrowRight','Home','End'].includes(e.key)||e.altKey||e.ctrlKey||e.metaKey)return;
 const at=characterTabButtons.indexOf(e.target);if(at<0)return;
 e.preventDefault();e.stopPropagation();
 const i=e.key==='Home'?0:e.key==='End'?characterTabButtons.length-1:(at+characterTabButtons.length+(e.key==='ArrowLeft'?-1:1))%characterTabButtons.length;
 characterTabButtons[i].focus();
});
function syncCharacterTabs(which){
 const visible=isCharacterPage(which);
 if(characterTabs.hidden===visible)characterTabs.hidden=!visible;
 hudSheet.toggleAttribute('data-character-window',visible);
 for(const tab of characterTabButtons){const active=String(tab.dataset.characterTab===which);if(tab.getAttribute('aria-selected')!==active)tab.setAttribute('aria-selected',active);}
 // Keep the active bookmark reachable on a narrow, horizontally scrolling
 // rail. Scrolling that rail must not move the inventory's content.
 if(visible)requestAnimationFrame(()=>{
  const tab=characterTabButtons.find(tab=>tab.dataset.characterTab===which);
  if(!tab||tab.getAttribute('aria-selected')!=='true'||characterTabs.scrollWidth<=characterTabs.clientWidth)return;
  const {left,right}=tab.getBoundingClientRect(),rail=characterTabs.getBoundingClientRect();
  if(left<rail.left)characterTabs.scrollLeft+=left-rail.left;
  else if(right>rail.right)characterTabs.scrollLeft+=right-rail.right;
 });
}
const interfaceRequests=new WeakMap();
const interfaceFeedback=installInterfaceFeedback({onActivate(point,target){
 if(dialogContext&&hudSheet.contains(target))dialogContext.feedbackPoint=point;
}});
function interfaceError(message,event){
 if(!interfaceFeedback.show(message,event?interfaceFeedback.pointFor(event):interfaceFeedback.current()))hint(message);
}
const cancelDeveloperMove=document.createElement('button');
cancelDeveloperMove.id='cancelDeveloperMove';cancelDeveloperMove.type='button';
cancelDeveloperMove.textContent='Cancel move';cancelDeveloperMove.hidden=true;
cancelDeveloperMove.style.pointerEvents='auto';
cancelDeveloperMove.onclick=()=>{if(placing?.type==='devPlayerMove')cancelPlacement();};
$('focus').after(cancelDeveloperMove);
const quickMenu=$('gameMenu');
const quickOpen=()=>!quickMenu.hidden&&!quickMenu.hasAttribute('data-hud-minimized');
const handStatus=document.createElement('section');
handStatus.id='handStatus';handStatus.hidden=true;handStatus.dataset.inPlay='';
handStatus.className='hand-status ui-surface';handStatus.setAttribute('aria-label','Hands and carrying weight');
handStatus.innerHTML='<div data-hand-side="off"><span>Left hand</span><strong></strong></div><div data-hand-side="main"><span>Right hand</span><strong></strong></div><div data-hand-side="both" hidden><span>Both hands</span><strong></strong></div>';
viewport.append(handStatus);
const handRows=Object.fromEntries([...handStatus.children].map(el=>[el.dataset.handSide,[el,el.lastElementChild]]));
function visibleMediaHands(p){
 const state=realmHandStatus(p),n=p.spellMediaHand??p.spellMediaDraw?.held?.length??0;if(!n)return state;
 const held=realmHandUse(p),label=n+' drawn card'+(n===1?'':'s');
 if(held.main==='spellDeck'&&!held.off)state.off=label;else if(held.off==='spellDeck'&&!held.main)state.main=label;return state;
}
const carryingSummary=document.createElement('button');
carryingSummary.id='carryingSummary';carryingSummary.className='carrying-summary';carryingSummary.type='button';
carryingSummary.hidden=true;carryingSummary.setAttribute('aria-controls','dialog');
carryingSummary.innerHTML=rpgGlyph('pack')+'<span><small>Inventory</small><strong></strong></span>';
handStatus.append(carryingSummary);
const carryingValue=carryingSummary.querySelector('strong');
carryingSummary.onclick=()=>{
 if(mode&&!layoutEditor.active()&&!sheetBlocksMovement())toggleHudFromShortcut('pack');
};
function refreshCarryingSummary(p){
 const active=!!(s.cargoCapacityVersion||s.carryPacksVersion);
 if(carryingSummary.hidden===active)carryingSummary.hidden=!active;
 if(!active)return;
 const {used,capacity}=carryingTotals(p);
 const value=cargoLabel(used,capacity),over=used>capacity;
 carryingSummary.toggleAttribute('data-over-capacity',over);
 if(carryingValue.textContent!==value){
  carryingValue.textContent=value;
  const unit=s.cargoMassVersion===1?'weight units':'items';
  const description='Inventory: carrying '+formatMass(used)+' out of '+formatMass(capacity)+' '+unit+(over?', over capacity':'');
  carryingSummary.setAttribute('aria-label',description);
  carryingSummary.title=description+'. Open or close Inventory.';
 }
}
const grappleEscapeButton=document.createElement('button');
grappleEscapeButton.id='grappleEscape';grappleEscapeButton.type='button';grappleEscapeButton.textContent='Break free';grappleEscapeButton.hidden=true;
grappleEscapeButton.setAttribute('aria-label','Attempt to break free of a physical grapple');
handStatus.append(grappleEscapeButton);
grappleEscapeButton.onclick=()=>{if(mode&&!layoutEditor.active()&&!sheetBlocksMovement())action({action:'grappleEscape'},false);};
const standProneButton=document.createElement('button');
standProneButton.id='standProne';standProneButton.type='button';standProneButton.textContent='Stand up';standProneButton.hidden=true;
standProneButton.setAttribute('aria-label','Stand from voluntary prone stance');
handStatus.append(standProneButton);
standProneButton.onclick=()=>{if(mode&&!layoutEditor.active()&&!sheetBlocksMovement())action({action:'standProne'},false);};
const standSeatButton=document.createElement('button');
standSeatButton.id='standSeat';standSeatButton.style.pointerEvents='auto';standSeatButton.type='button';standSeatButton.hidden=true;standSeatButton.textContent='Stand up';
standSeatButton.setAttribute('aria-label','Stand up from your chair');
handStatus.append(standSeatButton);
standSeatButton.onclick=()=>{if(mode&&!layoutEditor.active()&&!sheetBlocksMovement())void action(Number.isInteger(me().boatSeat)?{action:'boat',op:'stand',id:me().boatId}:{action:'standSeat'},false);};
const breathStatus=document.createElement('small');breathStatus.id='breathStatus';breathStatus.hidden=true;handStatus.append(breathStatus);
const tankStatus=document.createElement('small');tankStatus.id='tankStatus';tankStatus.hidden=true;handStatus.append(tankStatus);
const refillTankButton=document.createElement('button');refillTankButton.id='refillTank';refillTankButton.type='button';refillTankButton.textContent='Refill air tank';refillTankButton.hidden=true;handStatus.append(refillTankButton);
refillTankButton.onclick=()=>{if(mode&&!layoutEditor.active()&&!sheetBlocksMovement())action({action:'classRefillTank'},false);};
const igniteBladeButton=document.createElement('button');igniteBladeButton.id='igniteBladeOil';igniteBladeButton.type='button';igniteBladeButton.textContent='Ignite blade oil';igniteBladeButton.hidden=true;handStatus.append(igniteBladeButton);
igniteBladeButton.onclick=()=>{if(mode&&!layoutEditor.active()&&!sheetBlocksMovement())action({action:'classIgniteBladeOil'},false);};
function refreshHandStatus(p,spirit){
 const hide=(node,value)=>{if(node.hidden!==value)node.hidden=value;};
 const oil=realmBladeOilState(p,s.time);hide(igniteBladeButton,!mode||spirit||!oil||oil.litUntil>s.time);
 const breath=p.subclassBreath;hide(breathStatus,!mode||spirit||!breath);
 if(!breathStatus.hidden)breathStatus.textContent='Breath '+Math.ceil(breath.remaining*breath.factor)+' / '+Math.ceil(breath.capacity*breath.factor)+' s'+(breath.exposure?' · '+breath.exposure:'');
 const reservoir=p.carriedSlots?.back?.item==='classAirTankEmpty',tank=p.subclassAirTank;
 hide(tankStatus,!mode||spirit||!reservoir);
 if(!tankStatus.hidden)tankStatus.textContent=p.subclassTankRefill?'Refilling air reservoir…':'Air reserve: '+Math.ceil(tank?.remaining??0)+' s';
 hide(refillTankButton,tankStatus.hidden);refillTankButton.disabled=!!p.subclassTankRefill||(tank?.remaining??0)>=600-.01;
 const prone=!!(mode&&!spirit&&p.hp>0&&p.elementalStatuses?.prone?.voluntaryUntil>s.time);
 hide(standProneButton,!prone);standProneButton.disabled=!!p.elementalChannel||!!(p.combatCue?.contactEnd>s.time);
 const takingSeat=!!(mode&&!spirit&&p.hp>0&&(p.seatFixture||Number.isInteger(p.boatSeat)));
 hide(standSeatButton,!takingSeat);standSeatButton.textContent=p.seatFixture?.arrived||Number.isInteger(p.boatSeat)?'Stand up':'Cancel seating';
 standSeatButton.setAttribute('aria-label',Number.isInteger(p.boatSeat)?'Stand on the deck':p.seatFixture?.arrived?'Stand up from your chair':'Cancel approaching the chair');
 const gripping=!!(mode&&!spirit&&p.hp>0&&p.subclassGrappledUntil>s.time);
 hide(grappleEscapeButton,!gripping);
 grappleEscapeButton.disabled=gripping&&p.subclassEscapeAfter>s.time;
 grappleEscapeButton.textContent=grappleEscapeButton.disabled?'Break free (recovering)':'Break free';
 hide(handStatus,!!(!mode||spirit||p.runEnded||!s.realmHandsVersion));
 if(handStatus.hidden||hudDock.mobileActive()&&hudDock.minimized('hands'))return;
 refreshCarryingSummary(p);
 const state=visibleMediaHands(p);
 for(const [side,[row,value]] of Object.entries(handRows)){
  const hide=side==='both'?!state.both:state.both;
  if(row.hidden!==hide)row.hidden=hide;
  if(!hide){
   const name=(side==='both'?state.main:state[side])??'Empty';
   if(value.textContent!==name){value.textContent=name;value.title=name;}
  }
 }
}
const hudPanels=[
 ['hero','hero status',$('heroHud')],['world','world status',document.querySelector('.world-readout')],
 ['actions','combat controls',document.querySelector('.combat-tools')],['chat','nearby chat',$('nearbyChat')],
 ['hands','hands and carrying weight',handStatus],
 ['tutorial','tutorial',$('firstDayTutorial')],['field','quick controls',quickMenu],
 ['notices','notifications',$('noticePanel')],['patch','patch banner',$('patchPanel')],
 ['invites','party and faction invitations',$('socialInvites')]
];
const layoutEditor=installLayoutEditor({
 viewport,dialog:hudSheet,
 targets:[...hudPanels.map(([id,name,node])=>[node,id,name]),[hudSheet,'dialog','menu'],[$('minimizedSheets'),'minimizedMenus','minimized menus']],
 toggles:[$('layoutToggle'),$('layoutMenu'),$('layoutSheet')],reset:$('layoutReset'),
 canEdit:()=>!!mode&&dialogContext?.which!=='fallen',
 onToggle(on){
  if(on){
   if(document.pointerLockElement===canvas)document.exitPointerLock?.();
   closeTalkOverlay();stopMotion();reticle.hidden=true;
   if(directHudInput(document.activeElement))document.activeElement.blur();
   hint('Layout unlocked. Drag a panel to move it, or drag its edges to resize. Controller: LB/RB or L1/R1 to select, left stick to move, right stick to resize, A/✕ to lock.');
  }else{
   padMovementNeedsCenter=true;padGuardNeedsRelease=true;
   if(mode)hint('Interface layout locked.');
  }
 }
});
const criticalSheet=(which=dialogContext?.which)=>!mode||which==='fallen'||which==='buildGuide';
const sheetBlocksMovement=()=>hudSheet.open&&!hudSheet.hasAttribute('data-sheet-minimized')&&(criticalSheet()||dialogContext?.exiting);
const gameplayControlsFree=()=>!commandCamera&&!commandTransition&&!sheetBlocksMovement()&&!$('characterCreator')?.open&&!layoutEditor.active()&&!talkActive&&!directHudInput(document.activeElement)&&!document.activeElement?.closest?.('.realm-pad-keyboard');
const PANEL_MEMORY_PREF=KEY+'-panel-memory-v1';
const panelMemory=createPanelMemory({load:()=>get(PANEL_MEMORY_PREF),save:v=>put(PANEL_MEMORY_PREF,v),win:window});
const sheetBody=$('body');
let panelFrame=null;
const currentPanelKey=()=>panelFrame?.ready&&panelFrame.context===dialogContext?panelFrame.key:null;
const sheetVisibleForMemory=()=>hudSheet.open&&!hudSheet.hasAttribute('data-sheet-minimized');
const sheetScrollElement=()=>isCompactHudSheet(hudSheet)?sheetBody:hudSheet;
const captureSheet=panelMemory.observe(sheetBody,hudSheet,currentPanelKey,()=>dialogContext,sheetVisibleForMemory,sheetScrollElement);
function replacePanelMarkup(change){
 const key=panelFrame?.key,wasReady=panelFrame?.ready;
 if(!key)return change();
 const focus=wasReady?panelMemory.capture(key,dialogContext,sheetBody,sheetScrollElement(),sheetVisibleForMemory(),true):null;
 change();
 panelFrame.ready=true;
 panelMemory.restore(key,sheetBody,sheetScrollElement(),{visible:sheetVisibleForMemory(),liveFocus:focus});
}
const skillHotbarRoot=$('abilityBar');
 skillHotbarRoot.classList.add('skill-hotbars');
 skillHotbarRoot.setAttribute('aria-label','Your skill hotbars');
 const activeSkills=(p,time)=>availableSkills(p,specialNode,specialDescription,time).map(q=>({...q,remaining:q.remaining/REALM_PLAY_RATE,cooldown:q.id.startsWith('subclass:')?q.cooldown:Math.ceil(q.cooldown/REALM_PLAY_RATE)}));
 const skillHud=installSkillHotbars({
  root:skillHotbarRoot,viewport,avoidPanel:handStatus,collection:sheetBody,limit:MAX_SKILL_HOTBARS,
  registerPanel:(node,id)=>layoutEditor.register(node,id),syncLayout:()=>layoutEditor.sync(),
  player:()=>mode&&!spectator&&me()?.hp>0&&!realmIsSoul(me())&&!me().ghost?me():null,
  gameTime:()=>s?.time??0,skills:activeSkills,layout:skillHotbars,
  items:(p,time,bars)=>[...new Set(bars.flat())].flatMap(id=>{
   const w=hotbarWeapon(id);if(!w)return [];
   const gear=w.type==='gear'?p?.gearItems?.[w.key]:null;
   return [{id,name:gear?.name??(w.type==='item'?display(w.key):gear?.kind?display(gear.kind):'Missing weapon'),
    category:'Weapon',remaining:realmMailbagQuick(p,time)?0:Math.max(0,((p?.cooldowns?.[HOTBAR_WEAPON_COOLDOWN]??0)-time)/REALM_PLAY_RATE)}];
  }),
  mayUseItem:()=>!!mode&&!placing&&!quickOpen()&&!commandCamera&&!commandTransition&&!criticalSheet()&&!layoutEditor.active()&&!talkActive&&
   !directHudInput(document.activeElement)&&!me().ghost&&!realmIsSoul(me())&&me().hp>0&&!me().rest&&!me().rescue&&!realmActionChannel(me()),
  inCollection:()=>hudDock.sheetVisible()&&dialogContext?.which==='skills',
  mayEdit:()=>!!mode&&!spectator&&!layoutEditor.active()&&!me().ghost&&!realmIsSoul(me())&&me().hp>0&&!me().rescue,
  mayUse:()=>!!mode&&!placing&&!quickOpen()&&!hudDock.sheetVisible()&&gameplayControlsFree()&&
   !me().ghost&&!realmIsSoul(me())&&me().hp>0&&!me().rest&&!me().rescue&&!realmActionChannel(me()),
  openCollection:()=>open('skills'),
  async dispatch(payload){
   const current=thoughtSession;
   if(payload.op==='use'){
    payload.target=['person','rescue','enemy'].includes(selected?.sel)?selected.id:null;
    const aim=elementalCursorAim()?.castAim;if(aim)payload.castAim=aim;
   }
   const ok=await action(payload);
   if(ok&&mode==='solo'&&thoughtSession===current)put(KEY,s);
   return ok;
  }
 });
 let worldHudOpen=false,handHudOpen=false;
 const hudDock=installHudDock({
 viewport,sheet:hudSheet,canvas,live:()=>!!mode,
 mobileParts:['chat','world','hands','notices','tutorial','invites','patch'],
 mobileAvailable:id=>id!=='patch'||!$('patchNotice').hidden,
 mobileRequired:id=>id==='hands'&&[grappleEscapeButton,standProneButton,standSeatButton,breathStatus,tankStatus,refillTankButton,igniteBladeButton].some(n=>!n.hidden),
 mobileShortcut:()=>{if(!carryingSummary.hidden)carryingSummary.click();else if(mode&&!layoutEditor.active())toggleHudFromShortcut('pack');},

 canMinimizeSheet:()=>!criticalSheet()&&!dialogContext?.exiting,
 onMinimizeSheet:()=>{captureSheet();endTalk();},targets:hudPanels,
 canRestoreSheet:state=>!tooFarFromWorldSheet(state),
 describeSheet(){
  if(!dialogContext)return null;
  const {which,context}=dialogContext,where=typeof context==='string'?context:'';
  return {key:(isCharacterPage(which)?'character-window':which+':'+where),which,state:dialogContext,pages:pageTrail.slice(),
   label:$('title').textContent||which,scroll:hudSheet.scrollTop,
   draft:[...$('body').querySelectorAll('input,select,textarea')].map(f=>
    [f.tagName,f.type,f.name,f.id,f.value,f.checked])};
 },
 restoreOtherSheet(menu){
  open(menu.which,menu.state.context,true,menu.state);
  if(dialogContext!==menu.state)return;
  pageTrail.length=0;pageTrail.push(...menu.pages);$('menuBack').hidden=!pageTrail.length;
  [...$('body').querySelectorAll('input,select,textarea')].forEach((f,i)=>{
   const row=menu.draft[i];
   if(!row||f.tagName!==row[0]||f.type!==row[1]||f.name!==row[2]||f.id!==row[3]||f.type==='file')return;
   if(f.type==='checkbox'||f.type==='radio')f.checked=row[5];else f.value=row[4];
  });
  hudSheet.scrollTop=menu.scroll;
  $('hudMinimizeSheet').focus({preventScroll:true});
 },
 onBeforeHide(id){
  if(id==='chat'&&(talkActive||!voiceOptions.hidden))closeTalkOverlay();
  if(id==='actions'){clearTouchBlock();blockInput('button',false);}
 },
 onChange(){
  $('openMenu').setAttribute('aria-expanded',String(quickOpen()));
  layoutEditor.sync();
  if(hudDock.mobileActive()&&mode){
   const world=!hudDock.minimized('world'),hands=!hudDock.minimized('hands');
   if(world&&!worldHudOpen)refreshWorldStatus(me());
   if(hands&&!handHudOpen)refreshHandStatus(me(),realmIsSoul(me()));
   worldHudOpen=world;handHudOpen=hands;
  }else worldHudOpen=handHudOpen=false;
 }
});
document.addEventListener('focusin',e=>{
 if(mode&&directHudInput(e.target)){
  stopMotion();padMovementNeedsCenter=true;padGuardNeedsRelease=true;
 }
});
let inviteSignature=null,inviteRequest=null;
const invitationPanel=$('socialInvites'),invitationList=$('socialInviteList');
function updateInviteHud(){
 const p=mode?me():null;
 const ready=p&&p.hp>0&&!p.rescue&&!p.ghost&&!p.offline&&!realmIsSoul(p)&&document.body.dataset.spectating!=='true';
 const offers=!ready?[]:mode==='solo'?realmIncomingInvitations(s,role):s.socialView?.incoming??[];
 const pending=inviteRequest?.session===thoughtSession?inviteRequest.id:null;
 const shown=inviteHudMarkup(offers,socialPeers,esc,pending);
 if(inviteSignature!==shown){
  inviteSignature=shown;invitationList.innerHTML=shown;
  invitationPanel.hidden=!shown;layoutEditor.sync();
 }
}
invitationList.addEventListener('click',async e=>{
 const b=e.target.closest('button[data-social-reply]');
 if(!b||b.disabled||!mode||layoutEditor.active()||inviteRequest?.session===thoughtSession)return;
 const job=inviteRequest={id:b.dataset.socialReply,session:thoughtSession};
 updateInviteHud();
 try{await action({action:'socialReply',id:job.id,accept:b.dataset.answer==='accept'});}
 finally{if(inviteRequest===job)inviteRequest=null;updateInviteHud();}
});
function interactiveMenu(open=false,focus=false){
 if(open){cancelRangedMouse();stopRealmAmbience();}
 if(open)hudDock.reveal('field');
 quickMenu.hidden=!open&&(!mode||!hudDock.minimized('field'));
 $('openMenu').setAttribute('aria-expanded',String(quickOpen()));
 if(open){
  clearTouchBlock();closeTalkOverlay();
  const first=$('openInGame');first.focus({preventScroll:true});
 }else if(focus)$('openMenu').focus({preventScroll:true});
}
const firstDay=mountFirstDayTutorial($('firstDayTutorial'),$('firstDayOption'),{
 storage:{read:()=>{try{return localStorage.getItem(TUTORIAL_KEY);}catch{}},write:v=>{try{localStorage.setItem(TUTORIAL_KEY,v);}catch{}}},
 onFocus:()=>{closeTalkOverlay();}
});
const tutorialPanel=$('firstDayTutorial'),tutorialScroller=tutorialPanel.querySelector('[data-tutorial-list]');
panelMemory.observe(tutorialPanel,tutorialPanel,()=> 'hud:firstDay',()=>null,()=>!tutorialPanel.hidden);
function restoreTutorialPanel(){
 if(!tutorialPanel.hidden&&tutorialScroller)panelMemory.restore('hud:firstDay',tutorialPanel,tutorialPanel);
}

$("firstDayOption").addEventListener("click",()=>{if($("firstDayOption").getAttribute("aria-pressed")==="true")hudDock.reveal("tutorial");});
const tutorialSupplyActions=new Set(['gather','furnitureCraft','pickup','carryPack','corpseLoot','withdraw','drop']);
function tutorialGatheredItem(a){
 if(a.action!=='gather')return null;
 if(a.mode==='scoop')return 'water';
 if(!firstDay.needs('bush')&&!firstDay.needs('draw'))return null;
 if(typeof a.target!=='string'||! /^-?\d+,-?\d+$/.test(a.target))return null;
 const [x,y]=a.target.split(',').map(Number);
 if(Math.hypot(me().x-x-.5,me().y-y-.5)>3)return null;
 const node=resourceNodeAt(s,x,y);
 if(node?.kind==='spring')return 'water';
 if(node?.kind==='bush'&&node.food>0&&a.mode!=='seed'&&a.mode!=='uproot')return 'fruit';
 return null;
}
let tutorialTrail=null,tutorialSampleAt=0,tutorialWalk=0;
function trackTutorialTravel(t){
 if(t<tutorialSampleAt||!mode||!firstDay.needs('walk')&&!firstDay.needs('sprint'))return;
 tutorialSampleAt=t+230;
 const p=me(),last=tutorialTrail;
 tutorialTrail=p?{x:p.x,y:p.y,id:p.id,life:p.life,inside:p.inside,clearance:p.clearanceMove}:null;
 if(!p||p.hp<=0||p.rescue||p.rest||realmIsSoul(p)||!last||last.id!==p.id||last.life!==p.life||
    last.inside!==p.inside||last.clearance!==p.clearanceMove)return;
 const step=Math.hypot(p.x-last.x,p.y-last.y);
 if(step<.001||step>3)return; // No credit for a collision, teleport, or spawn.
 tutorialWalk+=step;
 if(tutorialWalk>=.35)firstDay.mark('walk');
 if(p.sprinting)firstDay.mark('sprint');
}
let tutorialPracticeAt=0;
function trackTutorialPractice(t,p){
 if(!mode||!p||t<tutorialPracticeAt||!firstDay.needs('animal-offer')&&!firstDay.needs('ready-magic')&&!firstDay.needs('cast-cantrip'))return;
 tutorialPracticeAt=t+600;
 firstDay.mark(...tutorialObservationSteps(p,{
  animals:firstDay.needs('animal-offer')?livestockAnimals(s):[],
  lastCast:firstDay.needs('cast-cantrip')?realmElementalView(s,p)?.last:null
 }));
}
function playLayout(){
 stopRealmAmbience();
 realmWindows.clear();
 rtsNextHeartbeat=0;rtsViewAt=0;
 if(mode==="solo"){delete me().rtsCommandMode;delete me().rtsCommandUntil;}
 clearInspection();
 syncDeveloperControls();
 heldAttack=null;
 tutorialTrail=null;tutorialSampleAt=0;tutorialWalk=0;tutorialPracticeAt=0;
 firstDay.sync(!!mode);restoreTutorialPanel();
 document.body.dataset.playing=String(!!mode);layoutEditor.sync();hudDock.resetMobile();hudDock.sync();
 visiblePartyPings.clear();soloPings=createPartyPingStore();
 thoughtSession++;privateThoughts.clear();overheadSpeech.clear();heardSpeech.clear();closeTalkOverlay();talkFeed.clear();talkFeed.show(!!mode&&(mode==='solo'||SELF));if(mode==='solo')soloSpeechRoom++;
 updateInviteHud();
 if(mode!=='live')$('friendsMenu').hidden=!mode||!(me().npcFactionMembership||me().nomadJourney);else $('friendsMenu').hidden=!s.socialView;
 if(!mode){layoutEditor.lock();interactiveMenu();hudDock.resetSheet(true);}
}
$('openMenu').onclick=()=>{const showing=!quickOpen();interactiveMenu(showing);impactAudio.play(showing?'scrollUnroll':'scrollFoldAway',.57);};
$('menuClose').onclick=()=>{interactiveMenu(false,true);impactAudio.play('scrollFoldAway',.54);};
 $('unstuck').onclick=async()=>{
  if(!mode||layoutEditor.active())return;
  const b=$('unstuck');b.disabled=true;
  try{if(await action({action:'unstuck'}))interactiveMenu(false,true);}
  finally{b.disabled=false;}
 };
const sneakButton=$('touchSneak');
const rtsAdvisorButton=document.createElement('button');
rtsAdvisorButton.id='talkToWarAdvisor';rtsAdvisorButton.type='button';rtsAdvisorButton.textContent='Talk to War advisor';rtsAdvisorButton.hidden=true;
$('unstuck').before(rtsAdvisorButton);
rtsAdvisorButton.onclick=()=>{const n=rtsView()?.advisor;if(n){interactiveMenu(false);void talkTo(n);}};
const pingButton=document.createElement('button');
pingButton.id='partyPing';pingButton.type='button';pingButton.textContent='Party Ping';
$('unstuck').before(pingButton);
pingButton.onclick=()=>{
 if(placing?.type==='partyPing'){placing=null;cursor=null;interactiveMenu(false);hint('Ping cancelled.');return;}
 if(!mode||layoutEditor.active()||me().hp<=0||me().ghost||me().rest||me().rescue)return;
 if(placing){hint('Finish or cancel the current placement before pinging.');return;}
 placing={type:'partyPing'};cursor=null;touchInspect=false;interactiveMenu(false);canvas.focus({preventScroll:true});
 hint('Click or tap explored ground to ping. Only you and your party can see it.');
};
function syncSneakControl(){
 if(!mode)return;
 const on=sneakIntent??realmSneaking(s,me());
 sneakButton.textContent=on?'Stand up':'Sneak';
 sneakButton.setAttribute('aria-pressed',String(on));
 canvas.dataset.sneaking=String(on);
}
async function toggleSneak(){
 if(!mode||sneakIntent!==null||layoutEditor.active()||me().hp<=0||me().rest||me().rescue)return false;
 sample(performance.now());const on=!realmSneaking(s,me());sneakIntent=on;
 if(localPose)localPose.sneaking=on;
 syncSneakControl();
 const ok=await action({action:'sneak',enabled:on});
 sneakIntent=null;
 if(localPose)localPose.sneaking=!!me().sneaking;
 syncSneakControl();return ok;
}
$('friendsMenu').onclick=()=>{if(mode==='live'||mode==='solo'&&(me().npcFactionMembership||me().nomadJourney))open('social');};
// Keep the family view available on keyboard, touch, and the existing gamepad menu.
const carryMenu=document.createElement('button');
carryMenu.type='button';carryMenu.id='corpseCarryMenu';carryMenu.textContent='Put down body';carryMenu.hidden=true;
$('pack').after(carryMenu);
carryMenu.onclick=async()=>{if(await action({action:me().carryIce?'dropIceBlock':'dropCorpse'}))interactiveMenu(false,true);};
const familyMenu=document.createElement('button');
familyMenu.type='button';familyMenu.id='familyTree';familyMenu.textContent='Family tree';
$('quests').after(familyMenu);
familyMenu.onclick=()=>{if(mode)open(realmIsSoul(me())?'soulSuccession':'familyTree');};
function openTalk(){
 if(realmIsSoul(me())||me().soulChannel){hint('You cannot speak in this state.');return;}
 if(!mode)return;
 if(mode==='live'&&!SELF){hint('Talk is available on the dedicated host.');return;}
 open('talk');clearTalkDraft();renderHeardNearby();
 $('talkInput')?.focus({preventScroll:true});
}
$('talk').onclick=()=>padOwnsCursor?openTalk():activateTalkOverlay();
document.addEventListener('pointerdown',e=>{
 if(!layoutEditor.active()&&quickOpen()&&!e.target.closest('#gameMenu,#openMenu,#layoutToggle')){
  interactiveMenu();
 }
},true);
let switchingFullscreen=false;
function refreshFullscreenButton(){
 const fullscreen=document.fullscreenElement===document.documentElement;
 const expanded=document.documentElement.dataset.viewportFit==='true';
 const label=fullscreen?'Exit fullscreen':expanded?'Exit expanded view':'Enter fullscreen';
 $('fullscreen').setAttribute('aria-label',label);
 $('fullscreen').setAttribute('aria-pressed',String(fullscreen||expanded));
 $('fullscreen').title=label;
 if($('spectatorFull'))$('spectatorFull').textContent=fullscreen?'Exit fullscreen':expanded?'Exit expanded view':'Fullscreen';
}
$('fullscreen').onclick=async()=>{
 if(switchingFullscreen)return;
 interactiveMenu();
 if(document.documentElement.dataset.viewportFit==='true'){
  delete document.documentElement.dataset.viewportFit;
  refreshFullscreenButton();screenSettings.resize(cam);
  return;
 }
 const entering=document.fullscreenElement!==document.documentElement;
 switchingFullscreen=true;
 try{
  const result=await screenSettings.toggleFullscreen();
  if(!result.ok&&entering&&!result.cancelled){
   document.documentElement.dataset.viewportFit='true';
   hint('Browser fullscreen unavailable. Using the full browser window.');
  }else if(!result.ok&&!result.cancelled)hint(result.message);
 }finally{
  switchingFullscreen=false;refreshFullscreenButton();screenSettings.resize(cam);
 }
};
document.addEventListener('fullscreenchange',refreshFullscreenButton);
refreshFullscreenButton();
// This affects menus only; realm actions still enforce their own range,
// permissions and visibility. A small margin absorbs replication jitter.
const SHEET_RANGE_MARGIN=.35;
const spatialSheetActor=()=>mode==='live'?(localPose??me()):me();
const liveSheetObject=b=>!!(b&&b.hp>0&&!b.dead&&!b.buried);
function worldSheetState(which,context){
 const state={which,context};
 if(which==='bed')state.bedAnchor=heroBed(s,spatialSheetActor());
 if(which==='warCamp')state.campAnchor=warControls()?.camp?.id;
 return state;
}
function tooFarFromWorldSheet(scope,p=spatialSheetActor()){
 if(!mode||!scope||!p)return false;
 const {which,context}=scope;
 const near=(o,r)=>!!(o&&Number.isFinite(o.x+o.y)&&distance(p,o)<=r+SHEET_RANGE_MARGIN);
 const sameLevel=o=>matchingHouseFloor(p,o);
 const sameRoom=o=>(p.inside??null)===(o.inside??null)&&sameLevel(o);
 const underRoof=id=>id!=null&&p.inside===id;
 switch(which){
  case 'livestock':{const n=livestockAnimal(s,context);return !n||n.dead||!near(n,1.65)||!sameRoom(n);}
  case 'resident':case 'requisition':{
   const n=s.people[context];
   return !liveSheetObject(n)||n.ghost||!near(n,2.2)||!sameRoom(n)&&!canSpeakToCitizen(s,p,n);
  }
  case 'social':case 'rescue':{
   if(which==='social'&&context==null)return false; // general Friends panel
   const q=s.players[context];
   return !q||q.ghost||which==='social'&&(q.hp<=0||q.offline)||which==='rescue'&&!q.rescue||
    !sameRoom(q)||!near(q,which==='social'?1.85:2.2);
  }
  case 'building':case 'posthouse':{
   if(which==='posthouse'&&context==null)return false; // general dispatch ledger
   const b=s.buildings[context];if(!liveSheetObject(b))return true;
   if(underRoof(b.id))return false;
   if(p.inside||houseLevel(p)>0)return true;
   if(b.type==='well')return !near(b,1.72);
   if(b.type==='flag')return !near(b,2.4);
   // A large building can be inspected from its wall or entrance.
   return !near(b,(b.radius??1)+2.4)&&!near(doorPoint(b),2.4);
  }
  case 'lockedDoor':{
   const b=s.buildings[context];
   return !liveSheetObject(b)||!b.door||!near(doorPoint(b),1.6);
  }
  case 'parley':{
   const flag=s.buildings[context];
   return !liveSheetObject(flag)||!near(flag,2.4);
  }
  case 'site':return !near(s.known?.[context?.id]??context,4);
  case 'bed':{
   const bed=scope.bedAnchor;
   return !bed||!(bed.outdoor?!p.inside:underRoof(bed.id))||houseLevel(p)!==(bed.floor??0)||!near(bed,.83);
  }
  case 'packStation':{
   if(!context?.station)return false;
   if(context.station==='fixture')return tooFarFromWorldSheet({which:'furniture',context},p);
   return !liveSheetObject(s.buildings[context.id])||!underRoof(context.id)||houseLevel(p)>0;
  }
  case 'furniture':{
   const id=context?.id;
   if(context?.inside){
    const room=s.buildings[context.inside];
    if(!liveSheetObject(room)||!underRoof(room.id))return true;
    return !near(listFurniture(s,room,houseLevel(p)).find(f=>f.id===id),2.2);
   }
   return !!p.inside||houseLevel(p)>0||!near(s.outdoorFurniture?.[id]??npcYardFixture(s,id),2.2);
  }
  case 'corpse':case 'groundPile':case 'physicalPack':{
   if(which==='physicalPack'&&!context?.ground)return false; // worn pack travels with the hero
   const d=s.drops[which==='physicalPack'?context.id:context];
   if(!d||which==='corpse'&&!corpseOnGround(d)||which==='physicalPack'&&!d.carryPack)return true;
   // Pickup authority also permits reaching through an open door.
   return !sameLevel(d)||!near(d,1.7);
  }
  case 'boat':{const c=s.boats?.[context];return !!p.inside||!c||!near(c,(boatSpec(c)?.length??0)*.5+1.3);}
  case 'bodyCart':{
   const c=bodyCartViews(s,interpolated).find(q=>q.id===context);
   return !!p.inside||houseLevel(p)>0||!near(c,1.85);
  }
  case 'ballista':return !near(s.ballistae?.[context],1.5);
  case 'construction':{
   const lot=s.construction?.[context],project=lot??workSite(s,context);
   return !near(project,lot?(constructionLotRadius(lot)||0)+2.75:2.75);
  }
  case 'node':return !near(context,2);
  case 'terrain':return !near(context,proceduralClassUnlocked(me(),'cls-rooftop-laundry-runner')?6.5:3);
  case 'warCamp':{
   const c=warControls()?.camp;
   return !!p.inside||!c||c.id!==scope.campAnchor||!(near(c.supplyAt??c,3)||c.bell?.built&&near(c.bell,1.8));
  }
  case 'warAdvisor':case 'warPolicy':{const n=s.people?.[context]??Object.values(s.players??{}).find(v=>v.id===context);return !near(n,which==='warAdvisor'?(isRtsRules()?2.5:8):2.2)||!sameRoom(n);}
  case 'fieldCampEntry':return warControls()?.access?.gate?.id!==context;
  case 'fieldCampPolicy':return warControls()?.access?.policy?.captain!==context;
  case 'fieldCampStaff':return warControls()?.rts?.fieldCampStaff?.id!==context;
  case 'warChallenge':return !warControls()?.watch?.encounter;
  case 'battlePlan':{
   if(context?.readOnly)return false; // a sealed copy in Inventory
   const c=warControls()?.camp;
   return !c||c.id!==context?.camp?.id||!underRoof(c.command?.id)||!near(c.table,1.25)&&!warControls()?.watch?.nearAdvisor;
  }
  default:return false;
 }
}

const realmWindows=createRealmWindows({
 sheet:hudSheet,body:sheetBody,current:()=>dialogContext,visible:()=>hudDock.sheetVisible()&&!criticalSheet(),
 canFocus:()=>!!mode&&!layoutEditor.active()&&!placing&&!sheetBlocksMovement(),
 activate:record=>activateRealmWindow(record),refresh:state=>{if(dialogContext===state)body(true);},refreshParked:refreshParkedInventory
});
function realmWindowKey(state){
 if(!state)return null;
 if(isCharacterPage(state.which))return 'character-window';
 return panelMemoryKey(state.which,state.context,(s?.realmId??s?.seed??'menu')+'/'+(mode??'title'));
}
function parkRealmWindow(){
 if(!mode||!dialogContext||criticalSheet()||dialogContext.exiting||!hudDock.sheetVisible())return false;
 captureSheet();
 return realmWindows.store(realmWindowKey(dialogContext),dialogContext,pageTrail,panelFrame);
}
function activateRealmWindow(record){
 if(!mode||tooFarFromWorldSheet(record.state)||sheetBlocksMovement())return false;
 if(realmIsSoul(me())&&corporealPanels.has(record.state.which))return false;
 const shown=realmWindows.take(record.key);if(!shown)return false;
 parkRealmWindow();
 releaseRoyalAudience();endTalk();closeTalkOverlay();interactiveMenu();
 dialogContext=shown.state;panelFrame=shown.frame;
 pageTrail.splice(0,pageTrail.length,...shown.pages);
 $('menuBack').hidden=!pageTrail.length;
 $('close').hidden=false;
 hudDock.resetSheet();
 realmWindows.restore(shown);
 syncCharacterTabs(dialogContext.which);
 layoutEditor.syncDialog();hudDock.sync();
 return true;
}
function currentCharacterStation(p=spatialSheetActor()){
 if(characterStation&&(characterStation.session!==thoughtSession||tooFarFromWorldSheet({which:'packStation',context:characterStation.station},p)))characterStation=null;
 return characterStation?.station??null;
}
function closeDistantWorldSheets(){
 const p=spatialSheetActor(),distant=state=>tooFarFromWorldSheet(state,p);
 const hadStation=!!characterStation;
 currentCharacterStation(p);
 if(hadStation&&!characterStation&&hudSheet.open&&dialogContext?.which==='crafting')body();
 if(hudSheet.open&&distant(dialogContext)){
  captureSheet();
  hudSheet.close(); // existing close handler releases dialogue and restores focus
 }
 hudDock.pruneSheets(state=>!distant(state));realmWindows.prune(state=>!distant(state));
}
$('menuBack').onclick=()=>{
 while(pageTrail.length&&tooFarFromWorldSheet(pageTrail.at(-1)))pageTrail.pop();
 const previous=pageTrail.pop();if(previous==='menu'){$('dialog').close();interactiveMenu(true);return;}
 if(previous)open(previous.which,previous.context,true,previous);
 else $('menuBack').hidden=true;
};
let lastClosedAudience=null;
function releaseRoyalAudience(scope=dialogContext){
  if(!mode||!scope?.audience||scope.audienceClosed)return;
  scope.audienceClosed=true;lastClosedAudience=scope.audience;
  void action({action:'endSpeak',id:scope.context,audience:scope.audience},true).then(ok=>{
   if(!ok&&lastClosedAudience===scope.audience)lastClosedAudience=null;
  });
}
function open(which,context=null,back=false,restore=null){
 if(which==='gameplayTools'&&!mayUseGameplay())return;
 if(which==='developerTools'&&!localDeveloperControls())return;
 if(which==='party'&&mode==='solo'&&!soloTools.unlocked())return;
 const nextSheet=restore??worldSheetState(which,context);
 if(tooFarFromWorldSheet(nextSheet)){hint('Move closer to use that.');return;}
 cancelRangedMouse();heldAttack=null;
 if(mode&&realmIsSoul(me())&&corporealPanels.has(which)){hint('You need a living body to do that.');return;}
 if(which==='build'&&mode&&!(s.constructionWelcome?.[role]===true||s.buildGuideAccepted===true))
  return open('buildGuide',null,back);
 clearTouchBlock();
 if(cam.fp&&document.pointerLockElement===canvas)document.exitPointerLock?.();
 if(which==='fallen'){layoutEditor.lock();realmWindows.clear();}
 const key=realmWindowKey(nextSheet),sameKey=key===realmWindowKey(dialogContext);
 if(!back&&!sameKey&&!criticalSheet(which)&&realmWindows.has(key)){
  const existing=realmWindows.contexts().find(state=>realmWindowKey(state)===key);
  if(existing&&activateRealmWindow({key,state:existing})){
   if(dialogContext.which===which||!isCharacterPage(which))return true;
   return open(which,context,true,restore);
  }
 }
 if(dialogContext?.audience&&(which!=='resident'||context!==dialogContext.context)&&!restore?.audience)
  releaseRoyalAudience();
 if(which!=='resident'||context!==talkSession)endTalk();
 const parked=which!=='fallen'&&!back&&!sameKey&&parkRealmWindow();
 if(parked){pageTrail.length=0;realmWindows.clearPosition();}
 const modal=hudDock.sheetVisible()&&!parked,fromMenu=quickOpen();
 if(!back&&!(isCharacterPage(which)&&isCharacterPage(dialogContext?.which))){
  if(!modal){pageTrail.length=0;if(fromMenu)pageTrail.push('menu');}
  else if(dialogContext?.which!==which||dialogContext?.context!==context)pageTrail.push(dialogContext);
 }
 captureSheet();
 hudDock.collapseMobile();closeTalkOverlay();interactiveMenu();
 dialogContext=nextSheet;
 panelFrame={key:panelMemoryKey(which,dialogContext.context,(s?.realmId??s?.seed??'menu')+'/'+(mode??'title')),context:dialogContext,ready:false};
 panelMemory.hydrate(panelFrame.key,dialogContext);
 const blocking=criticalSheet(which);
 if(blocking)stopMotion();
 if(hudSheet.open&&hudSheet.hasAttribute('data-modeless')===blocking)hudSheet.close();
 hudSheet.toggleAttribute('data-modeless',!blocking);
 hudDock.resetSheet();
 $('menuBack').hidden=which==='fallen'||which==='buildGuide'||!pageTrail.length;
 $('close').hidden=which==='fallen';
 // A fresh pane defaults to its top. Render then restores this pane's own position.
 hudSheet.scrollTop=0;sheetBody.scrollTop=0;
 if(!hudSheet.open){if(blocking)hudSheet.showModal();else hudSheet.show();}
 body();layoutEditor.syncDialog();hudDock.sync();
 if(blocking)realmWindows.clearPosition();
 else if(parked||!sameKey&&!back)realmWindows.positionNew();
 if(hudSheet.open&&which==='pack')firstDay.mark('kit-start');
 if(hudSheet.open&&which==='crafting')markPacksViewed();
 if(hudSheet.open&&which==='familyTree')firstDay.mark('view-family-tree');
 if(which==='inGame')$('body').querySelector('[data-act=resumeGame]')?.focus({preventScroll:true});
 if(which==='connections')void refreshBackupStatus();
 if(!back&&!sameKey)impactAudio.play(which==='pack'||which==='physicalPack'?'paperShuffle':which==='crafting'?'paperPlans':'scrollUnroll',.60);
 return true;
}
function toggleHudFromShortcut(which){
 if(hudSheet.open&&dialogContext?.which===which){
  if(hudDock.sheetVisible()){captureSheet();hudSheet.close();}
  else hudDock.showSheet();
  return;
 }
 open(which);
}
$('close').onclick=()=>{if(!dialogContext?.exiting){captureSheet();$('dialog').close();impactAudio.play('scrollFoldAway',.54);}};
$('dialog').addEventListener('cancel',e=>{if(layoutEditor.active()){e.preventDefault();layoutEditor.lock();}else if(dialogContext?.which==='fallen'||dialogContext?.exiting)e.preventDefault();});
$('dialog').addEventListener('close',()=>{if($('dialog').open)return;captureSheet();panelFrame=null;releaseRoyalAudience();clearTalkDraft();endTalk();dialogContext=null;realmWindows.clearPosition();if(!talkActive&&!directHudInput(document.activeElement))canvas.focus({preventScroll:true});});
function commands(){
 const info=$('warFieldState');if(!info)return;
 const w=warControls(),state=w?.status,challenge=w?.watch?.encounter;
 if(w?.rts){
  const advisor=rtsActor(w.rts.advisor),p=me();
  rtsAdvisorButton.hidden=!advisor||!!commandCamera||distance(p,advisor)>2.5||(p.inside??null)!==(advisor.inside??null)||!matchingHouseFloor(p,advisor);
  for(const el of document.querySelectorAll("[data-war-legacy],[data-war-modern]"))el.hidden=true;
  $("warField").hidden=true;
  if(challenge&&mode&&gameplayControlsFree()&&!dialogContext&&!placing&&warChallengeSeen!==challenge.gate+"@"+challenge.at){warChallengeSeen=challenge.gate+"@"+challenge.at;open("warChallenge",challenge.gate);}
  if(dialogContext?.which==="warAdvisor"&&$("dialog").open)syncRtsVoice();
  return;
 }
 if(dialogContext?.which==='warAdvisor'&&$('dialog').open&&hudDock.sheetVisible()){
  const prior=$('body').querySelector('.war-advisor-panel');
  if(prior&&prior.dataset.ordersState!==warAdvisorStamp(state)){
   const line=prior.contains(document.activeElement)?document.activeElement.dataset.line:null;
   body(true);
   if(line)Array.from($('body').querySelectorAll('[data-line]:not(:disabled)')).find(b=>b.dataset.line===line)?.focus({preventScroll:true});
  }
 }
 if(challenge&&mode&&gameplayControlsFree()&&!dialogContext&&!placing&&warChallengeSeen!==challenge.gate+'@'+challenge.at){
  warChallengeSeen=challenge.gate+'@'+challenge.at;open('warChallenge',challenge.gate);
 }
 for(const el of document.querySelectorAll('[data-war-legacy]'))el.hidden=!!w?.watch;
 for(const el of document.querySelectorAll('[data-war-modern]'))el.hidden=!w?.watch;
 const labels={muster:'Mustering',prepared:'Prepared',march:'Marching',returning:'Returning',rest:'At ease',dispatch:'Briefing'};
 $('warField').hidden=!mode||realmIsSoul(me())||s.warPlanning!==1||!state||!['draft','resting','assembling','mustered','preparing','battle','falling'].includes(state.phase);
 info.textContent=state?((state.phase==='mustered'&&state.fieldMarch==='following'?'Following your route':state.phase==='mustered'&&state.fieldMarch==='holding'?'Holding position':labels[state.phase]??display(state.phase??'waiting'))+
  (state.rows?' · Row '+((state.selectedRows??[state.selected??0]).map(i=>i+1).join(', '))+' / '+state.rows:'')+(state.pending?' · Relaying order':'')):'No battle plan in progress.';
 if(state?.phase==='assembling')info.textContent+=' · '+(state.musterBlock??(state.staging==='waiting'?'Waiting for the leader beyond the gate':state.musterTotal?(state.ready+'/'+state.musterTotal+' in position'):'Regiments are moving to the gate'));
}
for(const b of document.querySelectorAll('[data-war-field]'))b.onclick=()=>void warField(b.dataset.warField);
function syncSpectatorMenu(){
 const gate=$('spectatorMenu');
 if(gate)gate.hidden=!(OFFLINE&&!mode&&!spectator&&soloTools.unlocked());
}
function startSpectator(){
 if(!OFFLINE||mode||spectator||busy||originFlowBusy||!soloTools.unlocked()||$('lobby').hidden||$('dialog').open||
  characterCreator.open||$('originPicker')?.open)return;
 const camera={x:0,y:0,w:cam.w,h:cam.h,scale:cam.scale,h3:0,spectator:true};
 spectator={camera,prev:null,painted:-Infinity,phase:'starting'};
 $('lobby').hidden=true;$('spectatorOverlay').hidden=false;
 $('spectatorStatus').textContent='Finding a settlement…';$('spectatorClock').textContent='';
 document.body.dataset.spectating='true';
 $('spectatorExit').focus({preventScroll:true});
}
function exitSpectator(message=''){
 if(!spectator)return;
 spectator=null;
 landscape3d.hide();$('spectatorOverlay').hidden=true;delete document.body.dataset.spectating;
 for(const k of ['spectatorPhase','spectatorTown','spectatorTarget','spectatorWeek','spectatorDay','spectatorWarm','spectatorX','spectatorY'])
  delete canvas.dataset[k];
 canvas.setAttribute('aria-label','Explorable map. WASD moves. Left-click selects.');
 $('lobby').hidden=false;if(message)$('lobbyStatus').textContent=message;
 prev=performance.now();renderAt=-Infinity;
 syncSpectatorMenu();$('spectatorStart')?.focus({preventScroll:true});
}
function drawSpectatorFrame(t){
 const q=spectator,real=q.prev===null?0:Math.max(0,(t-q.prev)/1000);q.prev=t;
 if(document.hidden)return;
 if(!q.world){
  if(!q.firstFrame){q.firstFrame=true;return;}
  const w=createRealm(seed(),CURRENT_REALM_GEN);
  enableDirector(w,{combat:true});enableWorldCalendar(w,true,true);w.biomeEcology=1;
  prepareSoloRules(w);detachSpectatorSeat(w);
  q.world=w;q.units=new Map();
  q.tour=createSpectatorTour({world:w,pick:(from,visited,avoid)=>nextSpectatorTown(w,from,visited,avoid),
   resident:(town,prior,week)=>spectatorResident(w,town,prior,week),advance:(step,eye)=>tickSpectatorRealm(w,step,eye)});
 }
 const camera=q.camera;
 if(t-q.painted>=1000/30-.45)screenSettings.resize(camera);
 // Hold the wall clock on hidden tabs so a screen waking up never jumps
 // over the whole scenic handoff; the realm already pauses when hidden.
 q.clock=(q.clock??0)+Math.min(.15,real);
 const v=q.tour.step(q.clock,Math.min(.15,real),camera);
 if(!v.eye){
  if(q.clock>150)exitSpectator('No populated settlement was found in that realm. Start Spectator again for a new seed.');
  return;
 }
 const status=v.phase==='flight'?'Travelling to '+v.destination?.name:
  (v.person?.name??'Watching the town')+' · '+v.town.name;
 if(t-q.painted<1000/30-.45)return;
 const dt=Math.max(0,Math.min(.12,(t-q.painted)/1000));q.painted=t;
 if($('spectatorStatus').textContent!==status)$('spectatorStatus').textContent=status;
 const d=realmCalendarDate(q.world),read='Week '+v.weekNumber+' · Day '+v.day+'/7 · '+String(d.hour).padStart(2,'0')+':'+String(d.minute).padStart(2,'0');
 if($('spectatorClock').textContent!==read)$('spectatorClock').textContent=read;
 Object.assign(canvas.dataset,{spectatorPhase:v.phase,spectatorTown:v.town.id,spectatorTarget:v.person?.id??'',
  spectatorWeek:v.weekNumber,spectatorDay:v.day,spectatorWarm:v.pending,spectatorX:v.eye.x.toFixed(3),spectatorY:v.eye.y.toFixed(3)});
 Object.assign(camera,{x:v.eye.x,y:v.eye.y,scale:v.zoom,h3:v.height,fp:null,mist:null,spectatorFlight:v.phase==='flight'});
 const seen=new Set();
 for(const o of [...Object.values(q.world.people),...Object.values(q.world.foes)]){
  if((o.x-camera.x)**2+(o.y-camera.y)**2>(v.eye.spectatorRadius+5)**2)continue;
  seen.add(o.id);
  const last=q.units.get(o.id),f=1-Math.exp(-dt*17),smooth=!!last&&o.clearanceMove===last.clearanceMove;
  const x=smooth?last.x+(o.x-last.x)*f:o.x,y=smooth?last.y+(o.y-last.y)*f:o.y;
  const pose={...(smooth?last:null),x,y,aimX:o.aimX,aimY:o.aimY,face:o.face,inside:o.inside??null,
   houseHeight:o.houseHeight??0,excavationZ:o.excavationZ,clearanceMove:o.clearanceMove};
  q.units.set(o.id,sampleRealmGait(pose,smooth?x-last.x:0,smooth?y-last.y:0,dt));
 }
 for(const id of q.units.keys())if(!seen.has(id))q.units.delete(id);
 let relief=false;
 try{relief=landscape3d.available()&&landscape3d.draw(ctx,q.world,v.eye,camera,null,q.units,t/1000*REALM_PLAY_RATE,q.world.time,true);}
 catch(err){if(!q.reliefError){q.reliefError=true;console.warn('Spectator switched to Classic view.',err);}}
 if(!relief){landscape3d.hide();drawRealm(canvas,ctx,q.world,v.eye,camera,null,q.units,t/1000*REALM_PLAY_RATE,q.world.time,true);}
 canvas.dataset.renderer=relief?'3d':'2d';
}
function localDeveloperControls(){
 return OFFLINE&&mode!=='live'&&soloTools.unlocked();
}
function syncDeveloperControls(){
 const dock=$('shellActions');if(!dock)return; // The hosted edition keeps its own developer entry point.
 const enabled=localDeveloperControls();
 if(enabled)document.body.dataset.localDeveloper='true';
 else delete document.body.dataset.localDeveloper;
 $('developerModeLabel').hidden=!enabled;
 $('developerOptionsShortcut').hidden=!enabled;
}
function openLocalDeveloperOptions(){
 if(!localDeveloperControls()||spectator)return;
 if(mode==='solo'){open('party');void refreshSoulRoster();}
 else open('developerTools');
}
let elementalPress=null,attackModePending=false;
function readiedAttackSpell(p=me()){
 const spell=p.readySpell;
 return p.elementalMode&&!subclassReadyView(p)&&WEAPONS[p.weapon]?.line==='magic'&&typeof spell==='string'&&Object.hasOwn(REALM_SPELLS,spell)&&
  (p.learnedSpells?.includes(spell)||magicTrialSpellForUI()===spell)?spell:null;
}
async function toggleAttackMode(){
 if(attackModePending||!mode||placing||quickOpen()||!gameplayControlsFree()||
    me().hp<=0||me().rest||me().rescue||realmIsSoul(me()))return false;
 attackModePending=true;
 const enabled=!me().elementalMode;
 cancelRangedMouse();heldAttack=null;
 if(!enabled)elementalPress=null;
 try{return await action({action:'elemental',op:'toggle',enabled});}
 finally{attackModePending=false;}
}
function elementalAttackStart(from,aim=null){
 if(mode&&spellMediaUI?.isEquipped()&&!placing&&!me().carryIce&&!me().bodyCarry&&!me().carryingPlayerRole){
  return spellMediaUI.cast(aim?{aim}:undefined);
 }
 if(!mode||!me().elementalMode||me().carryIce||me().bodyCarry||me().carryingPlayerRole||placing)return false;
 if(elementalPress&&elementalPress.from===from&&(elementalPress.legacy||me().subclassReady||realmElementalView(s,me())?.focus!=='grimoire'))return true;
 const v=aim??aimHero(me()),picked=targetNow(),spell=readiedAttackSpell();
 elementalPress={from,role,id:me().id,legacy:!!spell};
 if(spell){void primaryCombat(v??undefined);return true;}
 void action({action:'elemental',op:'start',aim:v??undefined,...(picked&&Number.isFinite(picked.x+picked.y)?{x:picked.x,y:picked.y}:{}),castAim:elementalCursorAim()?.castAim});
 return true;
}
function elementalAttackEnd(from){
 const old=elementalPress;
 if(!old||from&&from!==old.from)return false;
 elementalPress=null;
 if(!old.legacy&&mode&&role===old.role&&me().id===old.id)void action({action:'elemental',op:'release',castAim:elementalCursorAim()?.castAim});
 return true;
}
function elementalAbortInput(){
 if(mode&&spellMediaUI?.interrupt())return true;
 if(!mode||!elementalPress&&!me().elementalChannel)return false;
 const legacy=!!elementalPress?.legacy;
 elementalPress=null;
 if(legacy&&!me().elementalChannel)return true;
 void action({action:'elemental',op:'interrupt'});
 return true;
}
const elementalUI=installElementalUI({
 viewport,view:()=>{
  if(!mode||spectator||realmIsSoul(me()))return null;
  const base=realmElementalView(s,me()),v=mode==='live'&&s.spellMediaView&&base?{...base,media:s.spellMediaView}:base,spell=readiedAttackSpell(),subclassReady=subclassReadyView(me());
  return spell&&v?{...v,readiedSpell:REALM_SPELLS[spell].name,subclassReady:null}:v?{...v,subclassReady}:v;
 },
 dispatch:a=>action(a),canUse:()=>!!mode&&gameplayControlsFree()&&!placing&&!quickOpen()&&me().hp>0,
 registerPanel:(node,id)=>layoutEditor.register(node,id),syncLayout:()=>layoutEditor.sync(),
 aim:()=>localAim??aimHero(me()),openEditor:id=>open('elementalGrimoire',id),closeEditor:()=>hudSheet.close(),
 focusCasting:()=>{captureSheet();hudSheet.close();requestAnimationFrame(()=>elementalUI.focusCasting());},
 attackStart:aim=>elementalAttackStart('hud',aim),attackEnd:()=>elementalAttackEnd('hud'),attackCancel:elementalAbortInput,
 selectedTarget:()=>['person','enemy','player'].includes(selected?.sel)?selected.id:null
});
spellMediaUI=installSpellMediaUI({
 viewport,view:()=>{
  if(!mode||spectator||realmIsSoul(me()))return null;
  const d=dialogContext?.which==='spellMedia'?s.drops?.[dialogContext.context?.drop]:null,ground=d?{id:d.id,blank:d.pack?.blankSpellCard??0,written:(d.modularDropView??realmModularDropView(s,me(),d))?.kind==='spellCard'}:null;
  if(mode==='live'&&s.spellMediaView)return {...s.spellMediaView,ground,...(ground&&!s.spellMediaView.known?.length?{known:mediaRecipes(me(),Math.max(40,s.spellMediaView.limits?.cardSeconds??2))}:{}),elementLetters:me().elementalKnown??['E','A','F','W']};
  const v=realmElementalView(s,me()),m=v?.media;
  return m?{...m,ground,...(ground&&!m.known?.length?{known:mediaRecipes(me(),Math.max(40,m.limits?.cardSeconds??2))}:{}),elementLetters:v.known}:null;
 },
 dispatch:async a=>{let reply;const ok=await action(a,false,r=>{reply=r;});return {...reply,ok};},
 canUse:()=>!!mode&&gameplayControlsFree()&&!placing&&!quickOpen()&&me().hp>0,
 registerPanel:(node,id)=>layoutEditor.register(node,id),syncLayout:()=>layoutEditor.sync(),
 aim:()=>{const bearing=localAim??aimHero(me()),sample=elementalCursorAim()?.castAim;return {aim:bearing,castAim:sample??{dir:bearing}};},
 openEditor:context=>open('spellMedia',context),gameplayFocus:()=>canvas.focus({preventScroll:true}),thought:thoughtNote
});
const soloTools=mountSoloToolGate({
 canUnlock:()=>mode!=='live',
 title:()=>!mode&&!$('lobby').hidden&&!$('dialog').open&&!$('characterCreator')?.open&&!$('originPicker')?.open,
 reveal:()=>{syncSpectatorMenu();syncDeveloperControls();if(hudSheet.open&&['settings','gameOptions'].includes(dialogContext?.which))body(true);}
});
syncSpectatorMenu();
syncDeveloperControls();
$('developerOptionsShortcut')?.addEventListener('click',openLocalDeveloperOptions);
$('spectatorStart')?.addEventListener('click',startSpectator);
$('spectatorExit')?.addEventListener('click',()=>exitSpectator());
$('spectatorFull')?.addEventListener('click',()=>{$('fullscreen')?.click();});
const releaseNotices=installReleaseNotices({onOpen:()=>open('releaseNotes'),panelMemory,soloTools});
$('recentChanges').onclick=()=>open('releaseNotes');
for(const id of ['pack','spellbook','special','quests','ledger','chronicle'])$(id).onclick=()=>open(id);
const areaSearchControl=document.createElement('button');areaSearchControl.id='areaSearch';areaSearchControl.type='button';areaSearchControl.textContent='Search the area';areaSearchControl.onclick=()=>open('areaSearch');$('pack').after(areaSearchControl);
$('openInGame').onclick=()=>open('inGame');
$('build').onclick=()=>mode?open('build'):hint('Start or continue a realm first.');
const terrainHeightPlan=Object.freeze({heightOnly:true});
let terrainHeightsOn=false;
$('nearbyHeights').onclick=()=>{
 if(!mode||layoutEditor.active())return;
 terrainHeightsOn=!terrainHeightsOn;
 $('nearbyHeights').setAttribute('aria-pressed',String(terrainHeightsOn));
 $('nearbyHeights').textContent='Nearby terrain height: '+(terrainHeightsOn?'On':'Off');
 interactiveMenu(false,true);
 hint(terrainHeightsOn?(cam.scale<19?'Terrain heights on. Zoom in to see the labels.':'Nearby terrain heights on.'):'Nearby terrain heights off.');
};
$('rotatePlacement').onclick=()=>{turnPlacement(placing,Math.PI/12);canvas.focus({preventScroll:true});};
$('reversePlacement').onclick=()=>{turnPlacement(placing,-Math.PI/12);canvas.focus({preventScroll:true});};
const isPolygonZone=plan=>plan?.type==='marketZone'||plan?.type==='livestockZone';
const polygonZoneName=plan=>plan?.type==='livestockZone'?'Livestock zone':'Market zone';
$('interact').onclick=()=>{
 // Touch/controller Interact must use the same door-first decision as E,
 // even when a stale building/stock selection is still on screen.
 if(!placing&&me().inside){const {eye,aim}=lookingAround();if(facingInteriorDoor(eye,aim))return interact();}
 if(!placing&&playerStallPanel.interact())return;
 return me().carryingPlayerRole||isPolygonZone(placing)||nearLivestockGate(me())||!selected||selected.sel==='livestock'?interact():useSelected();
};
// Mobile players need a persistent two-finger control next to Block,
// independent of the collapsible field menu.
const mobileBowAttack=document.createElement('button');
mobileBowAttack.id='archeryMobileAttack';mobileBowAttack.type='button';mobileBowAttack.hidden=true;
mobileBowAttack.textContent='Draw / fire';mobileBowAttack.title='Hold to draw; release to shoot. Block cancels.';
mobileBowAttack.setAttribute('aria-label','Hold to draw bow; release to fire');
mobileBowAttack.style.touchAction='none';mobileBowAttack.style.minHeight='44px';
$('block').before(mobileBowAttack);
const mobileBowVisible=()=>!!mode&&matchMedia('(any-pointer: coarse)').matches&&['bow','crossbow'].includes(me()?.weapon)&&!me()?.elementalMode&&!spellMediaUI?.isEquipped()&&s.combatRules===2;
function refreshMobileBowAttack(){const hidden=!mobileBowVisible();if(mobileBowAttack.hidden!==hidden)mobileBowAttack.hidden=hidden;}
function bindArcheryPointer(button,from){
 button.addEventListener('pointerdown',e=>{
  if(e.button!==0||!rangedMouseHero())return;
  canceledArcheryPointers.delete(e.pointerId);
  if(beginArcheryHold(from,{pointerId:e.pointerId})){
   e.preventDefault();rangedButtonPointer=e.pointerId;rangedButtonClickUntil=performance.now()+1000;
   try{button.setPointerCapture(e.pointerId);}catch{}
  }
 });
}
bindArcheryPointer($('attack'),'button');
bindArcheryPointer(mobileBowAttack,'mobileBow');
mobileBowAttack.addEventListener('click',e=>{e.preventDefault();e.stopPropagation();
 // An assistive activation without a physical press is a quick shot.
 if(!e.detail&&performance.now()>=rangedButtonClickUntil&&rangedMouseHero()){if(beginArcheryHold('mobileBow'))finishArcheryHold('mobileBow');}
});
window.addEventListener('pointerup',e=>{
 if(canceledArcheryPointers.delete(e.pointerId)){e.preventDefault();rangedButtonClickUntil=performance.now()+1000;return;}
 if(rangedButtonPointer!==e.pointerId)return;
 const from=rangedMouseHold?.from;rangedButtonPointer=null;e.preventDefault();rangedButtonClickUntil=performance.now()+1000;
 if(from==='mobileBow')finishArcheryHold('mobileBow');
 else if(finishArcheryHold('button'))interactiveMenu(false,true);
},true);
window.addEventListener('pointercancel',e=>{
 if(canceledArcheryPointers.delete(e.pointerId)){rangedButtonClickUntil=performance.now()+1000;return;}
 if(rangedButtonPointer===e.pointerId){rangedButtonPointer=null;rangedButtonClickUntil=performance.now()+1000;if(['button','mobileBow'].includes(rangedMouseHold?.from))cancelRangedMouse();}
},true);
$('attack').addEventListener('keydown',e=>{
 if((e.key===' '||e.key==='Enter')&&rangedMouseHero()){e.preventDefault();e.stopPropagation();if(!e.repeat){rangedButtonKey=true;beginArcheryHold('buttonKey');}}
});
$('attack').addEventListener('keyup',e=>{
 if((e.key===' '||e.key==='Enter')&&rangedButtonKey){rangedButtonKey=false;finishArcheryHold('buttonKey');e.preventDefault();e.stopPropagation();rangedButtonClickUntil=performance.now()+1000;}
});
$('attack').onclick=e=>{
 if(performance.now()<rangedButtonClickUntil)return;
 interactiveMenu(false,true);
 // Keep the explicit button for touch and controller accessibility.
 // A physical desktop pointer should never trigger a contextual strike.
 if(e.pointerType==='mouse'||e.pointerType==='pen'||!e.pointerType&&e.detail>0&&
    !e.sourceCapabilities?.firesTouchEvents&&!matchMedia('(any-pointer: coarse)').matches)return hint('Press Space to attack.');
 attack();
};
$('interior').onclick=()=>{const b=visualRoom();if(b)open('building',b.id);};
function requestLookLock(){
 if(document.pointerLockElement===canvas)return;
 const fail=()=>{if(cam.fp)hint('The browser did not lock the mouse. Press L or the Lock mouse button to retry.');};
 if(!canvas.requestPointerLock){fail();return;}
 try{const result=canvas.requestPointerLock();if(result?.catch)result.catch(fail);}catch{fail();}
}

function changePerspective(enable,lock=true,id=effectivePerspective()){
 if(!!cam.fp===enable||enable&&!['first-person','third-person'].includes(id))return false;
 stopMotion();releaseTouchFacing();pan=false;drag=null;pointer=null;localAim=null;
 if(enable){
  const p=localPose??me(),yaw=Math.atan2(p.aimY??0,p.aimX??p.face??1);
  cam.fp={yaw,pitch:id==='third-person'?-.40:-.12,fov:Math.PI/3,third:id==='third-person'};
  cam.x=p.x;cam.y=p.y;cam.h3=realmVisualHeight(s,p,.80);
  if(lock)requestLookLock();
 }else{
  delete cam.fp;
  if(document.pointerLockElement===canvas)document.exitPointerLock?.();
 }
 return true;
}
document.addEventListener('pointerlockchange',()=>{
 const locked=document.pointerLockElement===canvas;
 canvas.dataset.mouseLocked=String(locked);
 if(!cam.fp)return;
 if(!locked){
  stopMotion();
  if(mode&&!$('dialog').open)hint('Mouse free. Click an object to inspect, or press L to lock the mouse again.');
 }else{clearInspection();canvas.focus({preventScroll:true});}
});
document.addEventListener('mousemove',e=>{
 if(!cam.fp||document.pointerLockElement!==canvas||!gameplayControlsFree())return;
 if(!Number.isFinite(e.movementX)||!Number.isFinite(e.movementY))return;
 if(movingInput())sample(performance.now());
 const old=cam.fp;
 old.yaw=(old.yaw+e.movementX*.00245)%(2*Math.PI);
 old.pitch=Math.max(-1.42,Math.min(1.42,old.pitch-e.movementY*.00212));
 const aim=[Math.cos(old.yaw),Math.sin(old.yaw)];
 if(mode==='solo')setRealmFacing(me(),aim);else if(localPose)setRealmFacing(localPose,aim);
 localAim=aim;
 if(placing)cursor=screen(e);
});
function zoom(dir){if(movingInput())sample(performance.now());
 if(cam.fp){
  const before=cam.fp.fov;cam.fp.fov=Math.max(.66,Math.min(1.39,cam.fp.fov-dir*.045));
  if(cam.fp.fov!==before)firstDay.mark('zoom');
  return;
 }
 const before=cam.f;cam.f=Math.min(1,Math.max(cam.commandTopDown?.58:0,cam.f+dir*.046));
 if(cam.f!==before)firstDay.mark('zoom');
}
canvas.addEventListener('wheel',e=>{e.preventDefault();if(layoutEditor.active()||spellMediaUI?.wheel(e)||adjustRangedMouse(e))return;zoom(Math.sign(-e.deltaY));},{passive:false});
 // Consume field presses across mouse, pen, and touch before the map
 // handlers can select, attack, start a drag, or lock pointer controls.
 document.addEventListener('pointerdown',e=>{
  if(!mode||e.target!==canvas)return;
  if(directHudInput(document.activeElement)){
   e.preventDefault();e.stopImmediatePropagation();canvas.focus({preventScroll:true});return;
  }
  // Only a primary field press is gameplay here. Block and middle-drag
  // are handled separately; touch must first resolve into a tap or movement.
  if(!gameplayControlsFree()||e.button!==0||e.pointerType==='touch'||cam.fp&&document.pointerLockElement!==canvas)return;
  if(me().livestockHandling&&!placing){
   const handling=me().livestockHandling,picked=targetAt(screen(e));
   if(picked?.sel==='livestock'&&picked.id===handling.id){
    e.preventDefault();e.stopImmediatePropagation();return;
   }
  }
  if(interruptChannelFromInput()){e.preventDefault();e.stopImmediatePropagation();}
 },{capture:true,passive:false});
function screen(e){
 return drawingRelief||cam.fp?withBuildingQueries(s,()=>screenPoint(e)):screenPoint(e);
}
function screenPoint(e){
 if(cam.fp){
  const locked=document.pointerLockElement===canvas||!Number.isFinite(e.clientX+e.clientY);
  const point=locked?{x:cam.w*.5,y:cam.h*.5}:canvasPoint({x:e.clientX,y:e.clientY});
  const px=point.x,py=point.y,eye={...me(),...interpolated.get(me().id)};
  const plane=eye.inside?realmVisualHeight(s,eye):null;
  return {...reliefUnproject(s,cam,px,py,plane),px,py};
 }
 const {x:px,y:py}=canvasPoint({x:e.clientX,y:e.clientY});
 if(drawingRelief){
  const eye={...me(),...interpolated.get(me().id)};
  return {...reliefUnproject(s,cam,px,py,eye.inside&&(placing?.type==='furniture'||houseLevel(eye))?realmVisualHeight(s,eye):null),px,py};
 }
 return {x:(px-cam.w/2)/cam.scale+cam.x,y:(py-cam.h/2)/cam.scale+cam.y,px,py};}
// XY comes from the pointer (or a pinned touch target); height comes from
// the selected support, never from an unverified screen-space approximation.
function furnitureAimPoint(){
 return cam.fp?screen({}):pointer?screen({clientX:pointer.x,clientY:pointer.y}):cursor;
}
const furnitureAxisEnabled=plan=>plan?.type==='furniture'&&!Object.hasOwn(WAR_SIEGE_KITS,plan.item);
function nearbyPlacedFurniture(p,r=4.5){
 return Object.values(s.outdoorFurniture??{}).filter(row=>distance(p,row)<=r).map(outdoorFurnitureView).filter(Boolean);
}
function furnitureCandidate(plan,pt,force=false){
 const p=me(),room=s.buildings[p.inside],story=houseLevel(p);
 if(!pt&&!plan.anchor)return null;
 const Z=Number.isFinite(plan.z)?plan.z:null;
 const usePin=!!plan.anchor;
 let location=plan.anchor??pt,supportZ=usePin&&Number.isFinite(location.surfaceZ)?location.surfaceZ:undefined;
 const angle=plan.angle??0;
 // Each announced realm frame replaces the local view when needed.
 const stamp=[p.x,p.y,p.inside,story,angle,Z,location.x,location.y,supportZ,usePin,pt?.px,pt?.py,
  cam.x,cam.y,cam.h3,cam.scale,cam.fp?.pitch,cam.fp?.yaw,cam.fp?.fov,s.mapRevision,room?.furnishingRevision].join('/');
 if(!force&&plan.probe?.world===s&&plan.probe.stamp===stamp)return plan.probe.result;
 if(!usePin&&furnitureAxisEnabled(plan)&&drawingRelief&&Z===null&&!FURNITURE_ITEMS[plan.item]?.wallOnly){
  const fixtures=room?listFurniture(s,room,story):nearbyPlacedFurniture(p);
  const surface=pointedFurnitureSurface(s,cam,pt,fixtures,room,story);
  if(surface){location=surface;supportZ=surface.z;}
  else if(cam.fp&&!pt.hit)return null;
 }else if(!usePin&&cam.fp&&!pt.hit)return null;
 const target={x:location.x,y:location.y};
 if(!Number.isFinite(target.x+target.y))return null;
 const z=furnitureAxisEnabled(plan)?Z??supportZ:undefined;
 const info=inspectFurniturePlacement(s,p,plan.item,target.x,target.y,angle,z);
 const result={target,info,surfaceZ:supportZ};
 plan.probe={world:s,stamp,result};plan.lastCandidate=result;
 return result;
}
function pinFurniture(plan,placement,pixel=null){
 if(!placement)return;
 plan.anchor={...placement.target,surfaceZ:placement.surfaceZ};
 plan.pinScreen=pixel&&Number.isFinite(pixel.px+pixel.py)?[pixel.px,pixel.py]:null;
 plan.probe=null;
}
function followFurniturePointer(pixel){
 const plan=placing;
 if(plan?.type!=='furniture'||!plan.pinScreen||cam.fp)return;
 const [x,y]=plan.pinScreen;
 if(Math.hypot(pixel.px-x,pixel.py-y)>3){plan.anchor=null;plan.pinScreen=null;plan.probe=null;}
}
function adjustFurnitureHeight(direction){
 const plan=placing;
 if(!furnitureAxisEnabled(plan)||plan.pending)return;
 const pt=furnitureAimPoint(),previous=furnitureCandidate(plan,pt,true)??plan.lastCandidate;
 if(!previous){hint('Point at a location first.');return;}
 pinFurniture(plan,previous,pt);
 if(direction===0){plan.z=null;plan.anchor.surfaceZ=undefined;hud();return;}
 const current=plan.z??previous.info.fixture?.z??0;
 const heights=previous.info.heights??[];
 const next=direction>0?heights.find(z=>z>current+.0001):heights.slice().reverse().find(z=>z<current-.0001);
 if(!Number.isFinite(next)){hint(direction>0?'No higher support fits here.':'No lower support fits here.');return;}
 plan.z=next;hud();
}
function nudgeFurniture(dx,dy){
 const plan=placing,pt=furnitureAimPoint();
 if(!furnitureAxisEnabled(plan)||plan.pending)return;
 const previous=furnitureCandidate(plan,pt,true)??plan.lastCandidate;
 if(!previous){hint('Point at a location first.');return;}
 pinFurniture(plan,previous,pt);
 plan.anchor.x+=dx;plan.anchor.y+=dy;plan.anchor.surfaceZ=undefined;
 hud();
}
function confirmFurniturePlacement(plan,pt){
 if(!plan||plan!==placing||plan.pending)return;
 const candidate=furnitureCandidate(plan,pt,true);
 if(!candidate){hint('Point at a location first.');return;}
 const {target,info}=candidate;
 if(!info.ok){hint(info.reason);return;}
 plan.pending=true;
 void action({action:'furniturePlace',item:plan.item,...target,angle:plan.angle??0,
   ...(furnitureAxisEnabled(plan)&&Number.isFinite(info.fixture?.z)?{z:info.fixture.z}:{})}).then(ok=>{
  plan.pending=false;
  if(ok&&placing===plan){placing=null;rotatingPlacement=null;hint(display(plan.item)+' placed.');hud();}
 });
}
$('furnitureLower').onclick=()=>{adjustFurnitureHeight(-1);canvas.focus({preventScroll:true});};
$('furnitureRaise').onclick=()=>{adjustFurnitureHeight(1);canvas.focus({preventScroll:true});};
$('furnitureAuto').onclick=()=>{adjustFurnitureHeight(0);canvas.focus({preventScroll:true});};
$('furnitureConfirm').onclick=()=>{confirmFurniturePlacement(placing,furnitureAimPoint());canvas.focus({preventScroll:true});};

function mapPoint(x,y,rise=.045){
 return drawingRelief&&!cam.commandTopDown?reliefProject(cam,x,y,reliefHeight(s,x,y)+rise):{x:(x-cam.x)*cam.scale+cam.w/2,y:(y-cam.y)*cam.scale+cam.h/2};
}
let soloPings=createPartyPingStore(),pingSequence=0;
const visiblePartyPings=new Map();
function receivePartyPings(list,now,latency){
 const keep=new Set();
 for(const p of list){
  if(typeof p.id!=='string'||!Number.isFinite(p.x+p.y+p.left)||p.left<=latency||p.left>PARTY_PING_MS)continue;
  const prior=visiblePartyPings.get(p.id);keep.add(p.id);
  visiblePartyPings.set(p.id,{...p,end:Math.min(prior?.end??Infinity,now+p.left-latency)});
 }
 for(const id of visiblePartyPings.keys())if(!keep.has(id))visiblePartyPings.delete(id);
}
function localPingPoint(pt){
 const p=me();
 if(cam.fp&&!pt.hit)return {ok:false,message:'Look at nearby ground to place a ping.'};
 if(!fogShown(cam.mist,pt.x,pt.y,0))return {ok:false,message:'Choose ground you can see.'};
 return partyPingPoint(p,pt,(x,y)=>explored(p,x,y),(id,x,y)=>!!s.buildings[id]&&inRoom(s.buildings[id],x,y));
}
function placePartyPing(pt){
 const plan=placing;
 if(plan?.type!=='partyPing'||plan.pending)return;
 const spot=localPingPoint(pt);
 if(!spot.ok){hint(spot.message);return;}
 const nonce='ping-'+Date.now().toString(36)+'-'+(++pingSequence).toString(36);
 if(mode==='solo'){
  const t=performance.now(),result=soloPings.put('local',role,null,spot,t,nonce);
  if(result.ok){placing=null;cursor=null;}hint(result.message);return;
 }
 plan.pending=true;
 void action({action:'partyPing',x:spot.x,y:spot.y,nonce}).then(ok=>{
  if(ok&&placing===plan){placing=null;cursor=null;}
 }).finally(()=>{plan.pending=false;});
}
let adventureCache=null;
function adventureData(p=me()){
 if(mode!=='solo')return s.adventureView??null;
 const t=performance.now();
 if(!adventureCache||adventureCache.s!==s||adventureCache.p!==p||adventureCache.until<t)adventureCache={s,p,until:t+220,value:realmAdventureView(s,p)};
 return adventureCache.value;
}
function adventureAct(text,op,id,inn,worker=null){return button(text,{act:'adventureAct',op,id,inn,...(worker?{worker}:{})});}
function adventureNoticeBoard(p,b){
 const v=adventureData(p);if(!v||v.inn!==b?.id)return '<p>No posted notices yet.</p>';
 return '<h3>Notice board</h3><p class="dim">Read a notice, then speak to the waiting worker at the tavern counter to register your quest. New notices arrive in person from neighboring settlements.</p>'+
 (v.board.length?v.board.map(n=>'<article class="row"><div><strong>'+esc(n.title)+'</strong><small>Danger '+n.stage+'/4 · '+esc(n.reward)+' gold</small><p>'+esc(n.detail)+'</p>'+
 (n.needs?'<p>'+esc(Object.entries(n.needs).map(([k,v])=>v+' '+display(k)).join(', '))+'</p>':'')+'<p class="dim">Location '+Math.round(n.x)+', '+Math.round(n.y)+'</p></div>'+
 (n.status==='open'&&!v.completed?.includes(n.id)?adventureAct(v.selected?.id===n.id?'Selected':'Read notice','read',n.id,b.id):'<span>Answered</span>')+'</article>').join(''):'<p>No posted notices yet. Check again after the tavern workers arrive with local reports.</p>');
}
function adventureConversation(n,p){
 const v=adventureData(p);if(!v)return '';
 let out='';
 const company=v.companies?.find(c=>c.leader===n.id);
 if(company)out+=audienceCard('Adventurer recruitment',company.title??'Seeking company','<p>'+esc(company.count)+' companions so far. Introduce yourself and the leader will decide.</p>',company.eligible?adventureAct('Introduce myself and ask to join','join',company.id,v.inn):'<button disabled>Not currently eligible</button>');
 if(v.own?.leader===n.id)out+=audienceCard('Your adventuring company',v.own.name??'Party leader','<p>'+esc(v.own.initiative?'Taking initiative':v.own.order?.label??v.own.phase)+'</p><p class="dim">'+v.own.strikes+' / 2 warnings</p>',adventureAct('Leave this company','leave',v.own.id,v.inn??''));
 if(v.worker===n.id){
  const chosen=v.board?.find(q=>q.id===v.selected?.id);
  out+=audienceCard('Notice desk','Register or report a quest',
   '<p>Choose a notice from the wall board before starting a quest.</p>'+
   (chosen?'<p><strong>Selected: '+esc(chosen.title)+'</strong></p>':'')+
   (v.quest?'<p><strong>'+esc(v.quest.title)+'</strong> · '+(v.quest.ready?'Ready to turn in':'In progress')+'</p>':''),
   (!v.quest&&chosen?adventureAct('Start selected quest','start',chosen.id,v.inn,n.id):'')+
   (v.quest&&v.quest.inn===v.inn?adventureAct(v.quest.ready?'Turn in quest':'Report progress','finish',v.quest.id,v.inn,n.id):''));
 }
 return out;
}
function adventureJournal(p){
 const v=adventureData(p),q=v?.quest;if(!q&&!v?.own)return '';
 return '<section class="interaction-group"><h3>Adventuring</h3>'+
 (q?'<strong>'+esc(q.title)+'</strong><p>'+esc(q.detail)+'</p><p>Danger '+q.stage+'/4 · '+q.reward+' gold · '+(q.ready?'Ready: return to the original counter':'In progress')+'</p><p>'+Math.round(q.x)+', '+Math.round(q.y)+'</p>':'')+
 (v.own?'<p>'+esc(v.own.name??'Party leader')+' · '+esc(v.own.order?.label??v.own.phase)+'</p><p class="dim">'+v.own.strikes+' warnings</p>'+adventureAct('Leave company','leave',v.own.id,v.inn??''):'')+'</section>';
}
function paintNomadOrder(now,p){
 // Interpolated poses carry positions, not the player's explored tiles.
 const lesson=magicLessonData()?.own?.active,teacher=s.people?.[lesson?.teacher];
 const academy=lesson?.stage==='escort'&&teacher&&(!teacher.inside||teacher.inside===p.inside)?{x:teacher.x,y:teacher.y,label:'Follow '+teacher.name,kind:teacher.inside?'lesson':'magicTeacher'}:null;
 const adv=adventureData(p),order=adv?.own?.initiative?null:adv?.own?.order??(!adv?.own&&adv?.quest&&!adv.quest.ready?{x:adv.quest.x,y:adv.quest.y,label:adv.quest.title}:null);
 const q=academy??(order?{...order,kind:order.inside?'lesson':'adventure'}:null)??realmTownWorkTarget(s,p)??realmNomadOrderTarget(s,p);
 if(!q||p.inside&&q.kind!=='lesson'||p.ghost||!p.vision||!explored(p,q.x,q.y)||!fogShown(cam.mist,q.x,q.y,0))return;
 const y=Number.isFinite(q.y)?q.y:0;
 const project=drawingRelief?reliefProject(cam,q.x,y,realmVisualHeight(s,{x:q.x,y,inside:q.kind==='lesson'?p.inside:null,houseHeight:p.houseHeight},.66)):
  {x:(q.x-cam.x)*cam.scale+cam.w*.5,y:(y-cam.y)*cam.scale+cam.h*.5-13};
 if(project.behind||project.x<-20||project.y<-28||project.x>cam.w+20||project.y>cam.h+26)return;
 const x=project.x,z=project.y-12+Math.sin(now/220)*4;
 ctx.save();ctx.beginPath();ctx.moveTo(x-9,z-9);ctx.lineTo(x-3,z-9);ctx.lineTo(x-3,z-17);
 ctx.lineTo(x+3,z-17);ctx.lineTo(x+3,z-9);ctx.lineTo(x+9,z-9);ctx.lineTo(x,z+3);ctx.closePath();
 ctx.lineWidth=2.2;ctx.strokeStyle='#213220';ctx.fillStyle='#92ed78';ctx.stroke();ctx.fill();
 ctx.font='600 12px system-ui,sans-serif';ctx.textAlign='center';ctx.lineWidth=3;
 ctx.strokeText(q.label,x,z-22);ctx.fillText(q.label,x,z-22);ctx.restore();
}
function nomadResidentPanel(n,p){
 const view=realmNomadOrderView(s,p);
 if(!view||view.captain!==n.id)return '';
 const task=view.task;
 const text=task?'<p>'+esc(task.label)+(task.started?' · In progress':task.remaining!=null?' · Start before the caravan moves on':'')+'</p>':
  '<p class="dim">'+(view.settled?'Keep helping the settlement to earn the king’s favor.':'Follow the caravan and watch for a green order marker.')+'</p>';
 const kind=view.settled?'Service to the crown':'Caravan orders';
 const choices=button('Ask for an order',{act:'nomadAsk',id:n.id})+
  (view.canLeave?' '+button('Leave the nomad tribe',{act:'nomadLeave',id:n.id}):'')+
  (view.deliver?' '+button('Hand over the requested supplies',{act:'nomadDeliver',id:n.id}):'')+
  (view.settled&&!view.office?(view.holdings??[]).map(t=>button('Request '+t.name,{act:'nomadRequestSettlement',id:n.id,town:t.id})).join(' '):'');
 return audienceCard(kind,esc(n.name),text+'<p class="dim">'+view.score+' completed · Favor '+view.favor+' / 100'+
  (view.office?' · Appointed Captain':view.officerCandidate?' · First in line for a captaincy':'')+'</p>',choices);
}
function nomadCapturePanel(t){
 const view=realmNomadOrderView(s,me());
 if(!view?.settled||!t||!t.generated||t.faction===view.faction)return '';
 const war=Object.values(s.director?.wars??{}).some(w=>w.state==='active'&&(
  s.director.towns[w.origin]?.faction===view.faction&&s.director.towns[w.target]?.faction===t.faction||
  s.director.towns[w.target]?.faction===view.faction&&s.director.towns[w.origin]?.faction===t.faction));
 if(t.kind!=='warcamp'&&!war&&(t.relation??0)>-75)return '';
 return '<p>This claim will go to the king. You can ask him to appoint you afterward.</p>'+button('Claim for the king',{act:'nomadCapture',id:t.flag});
}

function paintPartyPings(t){
 const self=me(),visible=(x,y)=>explored(self,x,y)&&fogShown(cam.mist,x,y,0);
 const pings=mode==='solo'?soloPings.view('local',self,null,t,visible,()=>false):visiblePartyPings.values();
 const draw=(p,pose,preview=false)=>{
  if((self.inside??null)!==p.inside||houseLevel(self)!==p.houseHeight||!visible(p.x,p.y))return;
  const project=height=>drawingRelief?reliefProject(cam,p.x,p.y,realmVisualHeight(s,p,height)):
   {x:(p.x-cam.x)*cam.scale+cam.w*.5,y:(p.y-cam.y)*cam.scale+cam.h*.5-height*Math.max(15,Math.min(42,cam.scale*.64))};
  const q=project(.035);
  if(q.behind||q.x<-40||q.y<-50||q.x>cam.w+40||q.y>cam.h+50)return;
  drawPartyPing(ctx,q,project(.035+pose.lift*.85),(q.pixelScale??cam.scale)*.33,pose,preview);
 };
 for(const ping of pings){
  const left=ping.left===undefined?ping.end-t:ping.left;
  if(left<=0){if(mode!=='solo')visiblePartyPings.delete(ping.id);continue;}
  // A live snapshot includes both original remaining time and the local
  // deadline; the animation must advance between network snapshots.
  const remaining=ping.end===undefined?left:ping.end-t;
  if(remaining<=0){visiblePartyPings.delete(ping.id);continue;}
  draw(ping,partyPingPose(remaining));
 }
 if(placing?.type==='partyPing'&&!placing.pending){
  const pt=cam.fp?screen({}):pointer?screen({clientX:pointer.x,clientY:pointer.y}):cursor;
  if(pt){const spot=localPingPoint(pt);if(spot.ok)draw(spot,{lift:0,impact:null,alpha:1},true);}
 }
}
const teardownLabels={building:'Deconstruct Building',road:'Pull Up Road'};
const teardownPercent=q=>Math.max(0,Math.min(100,Math.floor(100*(q.done??0)/Math.max(1e-6,q.work??1))));
const teardownJobText=q=>teardownPercent(q)+'%'+(q.state?' · '+q.state:'');
const teardownPoint=(kind,o)=>kind==='building'?{kind,id:o.id}:{kind,x:Math.floor(o.x),y:Math.floor(o.y)};
function teardownVisible(p,o){
 return !!o&&fogShown(cam.mist,o.x,o.y,2)&&explored(p,o.x,o.y);
}
function teardownBuildingHit(pt,onlyMarked){
 const p=me(),pool=onlyMarked?Object.values(s.teardowns??{}).filter(j=>j.kind==='building')
  .map(j=>s.buildings[j.building??j.target]):Object.values(s.buildings);
 let hit=null,front=-Infinity;
 for(const b of pool){
  if(!b||b.hp<=0||b.type==='flag'||b.buried||!teardownVisible(p,b))continue;
  const test=(x,y)=>inRoom(b,x,y)||distance({x,y},doorPoint(b))<.32||
   b.type==='well'&&distance({x,y},b)<.60;
  if(!drawingRelief||!Number.isFinite(pt.px+pt.py)){
   if(test(pt.x,pt.y))return b;
   continue;
  }
  if(!cam.fp&&distance(b,pt)>(b.radius??1)+9)continue;
  const base=reliefHeight(s,b.x,b.y),peak=b.type==='tent'?1.42:b.type==='well'?1.21:
   2*(houseSpec(s,b)?.stories??(b.type==='tower'?2:1))+.48;
  const middle=reliefProject(cam,b.x,b.y,base+peak*.5);
  if(middle.behind||Math.abs(pt.px-middle.x)>(middle.pixelScale??cam.scale)*((b.radius??1)+.9))continue;
  for(let i=0;i<=Math.ceil(peak/.25);i++){
   const height=base+Math.max(0,peak-i*.25),q=reliefUnproject(s,cam,pt.px,pt.py,height);
   if(!Number.isFinite(q.x+q.y)||!test(q.x,q.y))continue;
   const face=reliefProject(cam,q.x,q.y,height);
   if(!face.behind&&face.depth>front){front=face.depth;hit=b;}
   // The first height that hits is the near face in orthographic view.
   if(!cam.fp)break;
  }
 }
 return hit;
}
function teardownTarget(pt,kind=null){
 const p=me();
 if(p.inside||houseLevel(p)||!pt||!Number.isFinite(pt.x+pt.y))return null;
 if(kind!=='road'){
  const b=teardownBuildingHit(pt,kind==null);
  if(b){
   const job=teardownAt(s,b.x,b.y,'building');
   if(job||kind)return {...teardownPoint('building',b),site:b,job,label:display(b.type)};
  }
 }
 if(kind!=='building'){
  const x=Math.floor(pt.x),y=Math.floor(pt.y),tile={x:x+.5,y:y+.5};
  if(teardownVisible(p,tile)){
   const job=teardownAt(s,x,y,'road'),tier=roadTier(s,x,y);
   if(job||kind&&(tier||roadAt(s,x,y))){
    return {kind:'road',x,y,site:tile,job,label:tier==='foot'?'Footpath':tier?display(tier)+' road':'Road'};
   }
  }
 }
 return null;
}
function teardownPayload(action,site){
 return site.kind==='building'?{action,kind:site.kind,id:site.id}:{action,kind:site.kind,x:Math.floor(site.x),y:Math.floor(site.y)};
}
function teardownSelected(site){
 return {sel:'teardown',kind:site.kind,id:site.id,x:site.site.x,y:site.site.y,label:site.label};
}
let teardownPending=false;
async function workTeardown(site){
 if(teardownPending||guardKey||me().hp<=0||me().rest)return;
 teardownPending=true;selected=teardownSelected(site);hud();
 try{
  if(!await action(teardownPayload('workTeardown',site)))return;
  const q=teardownAt(s,site.site.x,site.site.y,site.kind);
  if(!q&&selected?.sel==='teardown'&&selected.x===site.site.x&&selected.y===site.site.y)selected=null;
  if(mode==='solo')put(KEY,s);
  hud();
 }finally{teardownPending=false;}
}
function clickTeardown(pt,plan){
 const site=teardownTarget(pt,plan?.kind);
 if(!plan){
  if(!site?.job)return false;
  void workTeardown(site);return true;
 }
 if(plan.pending)return true;
 if(me().inside||houseLevel(me())){hint('Step outside before marking a teardown.');return true;}
 if(!site){hint(plan.kind==='building'?'Choose a building on the map.':'Choose a road tile on the map.');return true;}
 if(site.job){finishBuildPlacement(plan);selected=teardownSelected(site);hint('Already marked. Click or tap it from nearby to work.');hud();return true;}
 const order=teardownPayload('scheduleTeardown',site),info=inspectTeardown(s,me(),order);
 if(!info.ok){hint(info.reason);return true;}
 plan.pending=true;
 void action(order).then(ok=>{
  if(!ok||placing!==plan)return;
  finishBuildPlacement(plan);selected=teardownSelected(site);
  if(mode==='solo')put(KEY,s);
  hint(site.kind==='building'?'Building marked. Click or tap it from nearby to salvage materials.':'Road tile marked. Click or tap it from nearby to pull it up.');
  hud();
 }).finally(()=>{plan.pending=false;});
 return true;
}
// A staked plot is not a solid object: leave the displayed nodes
// clickable until they are cleared so a blueprint cannot block harvesting.
function constructionNodeTarget(best,hitNodes){
 const plot=best?.sel==='project'&&s.construction?.[best.id];
 if(!plot||plot.target)return best;
 return hitNodes.find(o=>o.sel==='node'&&o.kind!=='water'&&o.kind!=='spring'&&
  distance(plot,o)<=plot.radius+.8)??best;
}
function canSeeGameTarget(eye,o){
 if(!o||o.sel==='ground'||o.sel==='teardown'||o.sel==='site')return true;
 if(o.sel==='building'||o.sel==='door')return realmShowsStructure(eye,s.buildings[o.id])&&(o.sel!=='door'||realmSecretDoorKnown(s,eye,s.buildings[o.id]));
 if(o.sel==='wall')return realmShowsStructure(eye,o);
 if(o.sel==='project')return realmShowsStructure(eye,s.construction?.[o.id]??o);
 if(s.realmSight!==1)return true;
 if(o.sel==='node'&&standingTimber(o.kind))return realmCanSee(s,eye,o,{treeTarget:o.id});
 if(['person','partner','enemy','rescue'].includes(o.sel))return realmSneakVisible(s,eye,o);
 return realmCanSee(s,eye,o);
}
const objectContacts=createObjectContacts();
const contactRealm=()=>[mode,role,s?.seed,s?.realmId??''].join('/');
const markContact=target=>objectContacts.press(target,performance.now(),contactRealm());
const WORLD_DOUBLE_CLICK_MS=350,WORLD_DOUBLE_CLICK_SLOP=7;
let worldClick=null;
function forgetWorldClick(){
 if(worldClick?.timer!=null)clearTimeout(worldClick.timer);
 worldClick=null;
}
function continuesWorldClick(e){
 const q=worldClick,elapsed=e.timeStamp-q?.at;
 return !!q&&q.session===thoughtSession&&q.owner===contactRealm()&&q.body===me().id&&q.life===me().life&&q.fp===!!cam.fp&&
  elapsed>=0&&elapsed<=WORLD_DOUBLE_CLICK_MS&&q.alt===!!e.altKey&&
  Math.hypot(e.clientX-q.x,e.clientY-q.y)<=WORLD_DOUBLE_CLICK_SLOP;
}
function rememberWorldClick(e,id,run){
 const q={x:e.clientX,y:e.clientY,at:e.timeStamp,alt:!!e.altKey,session:thoughtSession,owner:contactRealm(),
  body:me().id,life:me().life,fp:!!cam.fp,id,timer:null};
 worldClick=q;
 if(run)q.timer=setTimeout(()=>{
  if(worldClick!==q)return;
  forgetWorldClick();
  if(mode&&q.session===thoughtSession&&q.owner===contactRealm()&&q.body===me().id&&q.life===me().life&&
     q.fp===!!cam.fp&&(!cam.fp||document.pointerLockElement===canvas)&&!document.hidden&&gameplayControlsFree()&&
     !guardKey&&!guardPickActive()&&!commandCamera&&!commandTransition&&!placing&&!layoutEditor.active())run();
 },WORLD_DOUBLE_CLICK_MS);
}
// Keep a lightweight identity, not a frozen object snapshot. The same
// interpolated actor/fixture pose used by the renderer anchors this card.
let inspection=null;
const worldInspection=createRealmInspection(canvas,{onClose:clearInspection});
function clearInspection(fade=false){
 const active=!!inspection;inspection=null;
 if(fade)worldInspection.dismiss();else worldInspection.hide();
 return active;
}
function inspectTarget(target,touch=false){
 if(!target?.sel||!Number.isFinite(target.x+target.y))return clearInspection();
 const {id,sel,kind,item,furniture,inside,role,x,y,label,forceTerrain}=target,p=me();
 inspection={owner:contactRealm(),ref:{id,sel,kind,item,furniture,inside,role,x,y,label,forceTerrain},
  origin:{x:p.x,y:p.y,inside:p.inside,distance:Math.hypot(p.x-x,p.y-y)},card:null,recheckAt:0};
 worldInspection.begin({touch});
 return true;
}
const pointerRoomKinds=new Set(['livestock','person','partner','enemy','rescue','furniture','bed','drop','corpse','bodyCart','ballista','node']);
function pointerRoomAllows(eye,target,checkPosition=true){
 if(!target||!pointerRoomKinds.has(target.sel)||target.fortWall)return true;
 if(target.inside)return target.inside===eye.inside&&matchingHouseFloor(eye,target);
 // Older loose props may have coordinates without a room tag. An open
 // doorway renders the contents, but an outdoor click must not use them.
 return !checkPosition||!!eye.inside||!roomAt(s,target.x,target.y);
}
function inspectionAt(pt,picked){
 if(picked)return picked;
 if(!Number.isFinite(pt?.x+pt?.y))return null;
 const p=me(),eye={...p,...interpolated.get(p.id)};
 if(!cam.fp){
  const q=mapPoint(eye.x,eye.y,.54);
  if(Math.hypot(pt.px-q.x,pt.py-q.y)<Math.max(5,cam.scale*.28))return {...eye,sel:'hero'};
 }
 if(drawingRelief){
  const ray=reliefContactRay(s,cam,pt);
  const max=cam.fp?(pt.hit?pt.forward+.06:23):ray?.origin[2]-(pt.surfaceHeight??-Infinity)+.10;
  return ray?landscape3d.structureContact(s,ray,max):null;
 }
 const b=roomAt(s,pt.x,pt.y);
 if(b&&!classicRoofPassesThrough(canvas,s,b.id))return {id:b.id,sel:'building',x:b.x,y:b.y};
 let best=null,nearest=.38;
 for(const wall of Object.values(s.walls??{})){
  const {a,b}=wall,u=b.x-a.x,v=b.y-a.y,length=u*u+v*v;
  if(length<.000001)continue;
  const t=Math.max(0,Math.min(1,((pt.x-a.x)*u+(pt.y-a.y)*v)/length));
  const d=Math.hypot(pt.x-a.x-t*u,pt.y-a.y-t*v);
  if(d<nearest){nearest=d;best={id:wall.id,sel:'wall',x:(a.x+b.x)*.5,y:(a.y+b.y)*.5};}
 }
 return best;
}
function currentInspectionTarget(ref,eye){
 const {sel,id,kind}=ref;
 let o=null;
 if(sel==='hero')o=eye;
 if(sel==='partner'||sel==='rescue'){
  const n=s.players[ref.role];
  if(n?.id===id&&!n.ghost&&(!n.offline||n.rescue)&&(n.hp>0||n.rescue))o=n;
 }
 if(sel==='person'){const n=s.people[id];if(n?.hp>0&&!n.bed)o=n;}
 if(sel==='livestock'){const n=livestockAnimal(s,id);if(n&&!n.dead)o=n;}
 if(sel==='enemy'){const n=s.foes[id];if(n?.hp>0&&!n.dead)o=n;}
 if(sel==='building'||sel==='door'||sel==='bed'){
  const n=s.buildings[id];if(n?.hp>0)o=sel==='door'?(architectureDoorless(n)?null:doorPoint(n)):sel==='bed'?heroBed(s,eye):n;
  if(sel==='bed'&&o?.furniture!==ref.furniture)o=null;
 }
 if(sel==='wall'){const n=s.walls?.[id];if(n)o={...n,x:(n.a.x+n.b.x)*.5,y:(n.a.y+n.b.y)*.5};}
 if(sel==='project')o=s.construction?.[id]??workSite(s,id);
 if(sel==='corpse'||sel==='drop'){const n=s.drops[id];if(n&&corpseOnGround(n))o=n;}
 if(sel==='bodyCart')o=bodyCartViews(s,interpolated).find(n=>n.id===id);
 if(sel==='ballista')o=s.ballistae?.[id];
 if(sel==='furniture'){
  const b=s.buildings[ref.inside];
  if(b&&eye.inside===b.id)o=listFurniture(s,b,houseLevel(eye)).find(f=>f.id===id);
  else if(!eye.inside)o=outdoorFurnitureView(s.outdoorFurniture?.[id])??npcYardFixture(s,id);
 }
 if(sel==='site'||sel==='ground')o=ref;
 if(sel==='teardown'){const n=kind==='building'?s.buildings[id]:ref;const job=n&&teardownAt(s,n.x,n.y,kind);if(job)o={...n,job};}
 if(sel==='node'){
  if(kind==='snowCover'){
   const [q,r]=terrainHex(ref.x,ref.y);
   if(s.fineSnow?.[id])o=fineSnowSurface(s,q,r);
  }else if(kind==='water'||kind==='ice'){
   if(s.fineWaterVersion===1){
    const q=fineWaterCell(s,...terrainHex(ref.x,ref.y));
    if(kind==='ice'?q.ice&&q.mass>0:!q.ice&&fineWaterGatherable(s,ref.x,ref.y))o=ref;
   }else if(kind==='water'&&(looseWaterAt(s,Math.floor(ref.x),Math.floor(ref.y))||waterTile(surfaceAt(s,ref.x,ref.y))))o=ref;
  }
  else{
   const n=resourceForInstance(s,id);
   if(n?.kind===kind)o={...n,x:n.x??ref.x,y:n.y??ref.y};
  }
 }
 if(!o)return null;
 const moving=['hero','person','enemy','partner','rescue','livestock'].includes(sel);
 const target={...ref,...o,...(moving?interpolated.get(o.id):null),sel,id};
 if(sel==='bed'||sel==='furniture'&&eye.inside){target.inside=eye.inside;target.houseHeight=houseLevel(eye);}
 // Versioned hosted views include only currently visible actors. In a
 // local realm recheck sight, floor, exploration and fog before painting.
 if(!pointerRoomAllows(eye,target)||moving&&sel!=='hero'&&!inspectionActorVisible(eye,target))return null;
 if(!explored(eye,target.x,target.y)||!fogShown(cam.mist,target.x,target.y,2)||!canSeeGameTarget(eye,target))return null;
 return target;
}
function paintInspection(t,eye,suppressed){
 if(!inspection)return;
 if(inspection.owner!==contactRealm()||!mode){clearInspection();return;}
 if(worldInspection.expired(t)){clearInspection(true);return;}
 const origin=inspection.origin;
 if((eye.inside??null)!==(origin.inside??null)){clearInspection(true);return;}
 if(suppressed||placing||layoutEditor.active()||sheetBlocksMovement()||quickOpen()){worldInspection.hide();return;}
 const target=currentInspectionTarget(inspection.ref,eye);
 if(!target){clearInspection(true);return;}
 if(target.sel!=='hero'&&Math.hypot(eye.x-origin.x,eye.y-origin.y)>1.3&&
    Math.hypot(eye.x-target.x,eye.y-target.y)>Math.max(2.4,origin.distance+1.1)){
  clearInspection(true);return;
 }
 if(t>=inspection.recheckAt){
  inspection.card=realmWorldCard(s,me(),target.sel==='ground'?null:target,target,{resourceNodeAt});
  inspection.recheckAt=t+240;
 }
 const actor=['hero','person','enemy','partner','rescue','livestock'].includes(target.sel);
 const cart=target.sel==='bodyCart',building=target.sel==='building';
 const rise=actor?(target.rescue?.state==='carried'?.90:target.rescue?.state==='downed'?.32:1.03):
  building?.80:target.sel==='door'?.85:cart?.46:target.sel==='furniture'?.38+(target.z??0):.30;
 const point=drawingRelief?reliefProject(cam,target.x,target.y,realmVisualHeight(s,target,rise)):
  {x:(target.x-cam.x)*cam.scale+cam.w/2,y:(target.y-cam.y)*cam.scale+cam.h/2-(actor?.47:cart?.27:0)*cam.scale};
 worldInspection.paint(point,cam,inspection.card);
}

// The visible stakes sit near a project's center, but the reserved ground
// is also an interaction surface. Road jobs still use their active segment.
function constructionPlotHit(eye,pt,plots){
 if(houseLevel(eye)||!explored(eye,pt.x,pt.y)||!fogShown(cam.mist,pt.x,pt.y,2))return null;
 let best=null,bestDistance=Infinity;
 for(const o of plots){
  if(!constructionLotContains(o,pt.x,pt.y)||!canSeeGameTarget(eye,o))continue;
  const d=distance(o,pt);
  if(d<bestDistance){best=o;bestDistance=d;}
 }
 return best;
}
function snowClickTarget(eye,pt,max=Infinity){
 if(s.snowDriftsVersion!==1||!s.fineSnow||eye.inside||houseLevel(eye)||eye.bridgeUnder)return null;
 const visible=(q,r)=>{
  const {x,y}=hexCenter(q,r,TERRAIN_HEX_RADIUS);
  return explored(eye,x,y)&&fogShown(cam.mist,x,y,2);
 };
 const hit=drawingRelief?fineSnowRayContact(s,cam,pt,eye,visible):null;
 if(drawingRelief&&(!hit||hit.t>max+.01))return null;
 const [q,r]=hit?[hit.q,hit.r]:terrainHex(pt.x,pt.y),id=hexKey(q,r);
 if(!s.fineSnow[id]||!visible(q,r))return null;
 const row=fineSnowSurface(s,q,r);
 const o={x:row.x,y:row.y,id,sel:'node',kind:'snowCover',label:row.loose?'Loose snow':'Packed snow',packed:row.packed,loose:row.loose};
 return pointerRoomAllows(eye,o)&&canSeeGameTarget(eye,o)?o:null;
}
function inspectionActorVisible(eye,o){
 const house=o.inside&&s.buildings[o.inside];
 return realmSneakVisible(s,eye,o)&&matchingHouseFloor(eye,o)&&(!houseSpec(s,house)||eye.inside===house.id||distance(eye,house)<=house.radius+1.15&&cam.scale>=12);
}
function targetAt(pt){
 return withBuildingQueries(s,()=>targetAtPoint(pt));
}
function targetAtPoint(pt){
 const x=Math.floor(pt.x),y=Math.floor(pt.y);
 if(!Number.isFinite(x+y))return null;
 const eye={...me(),...interpolated.get(me().id)};
 // Check expensive sight and house-floor visibility only after geometry
 // says this pointer can actually hit the candidate. Keep the original
 // pose for the authority-side visibility check, separate from the drawn one.
 const sources=new WeakMap(),sameRoom=o=>!o.inside||eye.inside===o.inside;
 const pickable=(o,view)=>{sources.set(view,o);return view;};
 const authed=o=>!sources.has(o)||inspectionActorVisible(eye,sources.get(o));
 const bed=s.retribution?heroBed(s,eye):null;
 const room=eye.inside?s.buildings[eye.inside]:null;
 const fixtures=room?listFurniture(s,room,houseLevel(eye)):[...nearbyPlacedFurniture(eye),...npcYardFixtures(s,eye)];
 const plots=Object.values(s.construction??{}).map(x=>({...x,sel:'project',label:display(x.type)+' site',r:x.radius+.18}));
 const candidates=[
  ...fixtures.map(f=>({...f,sel:'furniture',r:Math.max(.26,Math.hypot(f.w,f.d)*.53),label:display(f.item)})),
  ...(bed?[{...bed,sel:'bed',label:'Bed',r:.32}]:[]),
  ...Object.values(s.players).filter(x=>x.role!==role&&!x.ghost&&(!x.offline||x.rescue)&&sameRoom(x)).map(x=>pickable(x,{...x,sel:x.rescue?'rescue':'partner',label:x.rescue?(x.name??'Player')+' · '+rescueLabel(x.rescue):x.name??'Host',r:x.rescue?.state==='carried'?.32:.47})),
  ...Object.values(s.foes).filter(x=>!x.dead&&sameRoom(x)).map(x=>pickable(x,{...x,sel:'enemy',label:x.creature,r:.56})),
  ...Object.values(s.people).filter(x=>!x.bed&&x.hp>0&&sameRoom(x)).map(x=>pickable(x,{...x,sel:'person',label:x.name,r:.47})),
  ...Object.values(s.drops).filter(x=>corpseOnGround(x)&&sameRoom(x)).map(x=>pickable(x,{...x,sel:x.corpse?'corpse':'drop',label:x.corpse?corpseName(me(),x):x.iceBlock?'Ice block':x.carryPack?carryPackLabel(x.carryPack.kind):(x.modularDropView??realmModularDropView(s,me(),x))?.name??'Dropped supplies',r:x.corpse?(x.corpse.shape==='ooze'?.48:.68):.4})),
  ...Object.values(s.boats??{}).filter(sameRoom).filter(x=>boatSpec(x)).map(x=>pickable(x,{...x,sel:'boat',label:boatSpec(x).name,r:boatSpec(x).length*.53})),
  ...bodyCartViews(s,interpolated).filter(sameRoom).map(x=>pickable(x,{...x,sel:'bodyCart',label:'Handcart',r:.77})),
  ...Object.values(s.ballistae).filter(sameRoom).map(x=>pickable(x,{...x,sel:'ballista',label:'Mini-ballista',r:.5})),
  ...(s.retribution?Object.values(s.roadJobs??{}).map(j=>workSite(s,j.id)).filter(Boolean).map(j=>({...j,sel:'project',r:.60})):[]),
  ...livestockAnimals(s).filter(sameRoom).map(q=>pickable(q,{...q,...interpolated.get(q.id),sel:'livestock',label:LIVESTOCK[q.animal]?.name??'Livestock',r:LIVESTOCK[q.animal]?.r??.4})),
  ...plots,
  ...Object.values(s.buildings).filter(b=>b.hp>0&&(b.type==='flag'||b.type==='well')&&realmShowsStructure(eye,b)).map(b=>({...b,sel:'building',label:display(b.type),r:b.radius+.2}))
 ];
 for(const b of Object.values(s.buildings))if(b.type!=='flag'&&b.type!=='well'&&b.hp>0&&!architectureDoorless(b)&&!houseLevel(eye)&&realmSecretDoorKnown(s,eye,b)){const d=doorPoint(b);candidates.push({...d,id:b.id,sel:'door',label:display(b.type)+' door',r:.65});}
 const q=sitesFor(s,...chunkAt(pt.x,pt.y));if(q&&!s.directed)candidates.push({...q,sel:'site',label:q.name,r:2.45});
 const nodes=new Set();
 function nodeCandidate(u,v,base=false){
  const id=cellKey(u,v);
  if(nodes.has(id)||!explored(eye,u,v))return;nodes.add(id);
  const roots=resourceNodesAt(s,u,v);
  for(const node of roots){
   const n=node.kind,pos={x:node.x??u+.5,y:node.y??v+.5};
   if(explored(eye,pos.x,pos.y))candidates.push({...pos,id:resourceInstanceId(u,v,node),grassSlot:node.grassSlot,sel:'node',label:display(n),kind:n,r:.54});
  }
  if(foliageVisible(cam)){
   const row=woodlandResourceAt(s,u,v);
   if(row&&explored(eye,row.x,row.y))candidates.push({...row,id:resourceInstanceId(u,v,row),sel:'node',r:.36});
  }
  if(!base||roots[0]?.kind==='spring')return;
  if(s.fineWaterVersion===1){
   const [q,r]=terrainHex(pt.x,pt.y),source=fineWaterCell(s,q,r);
   if(source.head!=null&&source.head>groundHeight(s,pt.x,pt.y)+1e-8){
    if(source.ice){candidates.push({x:source.x,y:source.y,id:'ice:'+hexKey(q,r),sel:'node',label:'Ice block',kind:'ice',r:.27,base});return;}
    if(!source.ice&&fineWaterGatherable(s,pt.x,pt.y))candidates.push({x:pt.x,y:pt.y,id,sel:'node',label:'Water',kind:'water',r:.26,base});
   }
   // A neighboring fine cell can be wet while this point is genuinely
   // dry. Do not fall through to the old one-square water pick box.
   return;
  }
  if(looseWaterAt(s,u,v)||waterTile(surfaceAt(s,u,v))){
   candidates.push({x:u+.5,y:v+.5,id,sel:'node',label:'Water',kind:'water',r:.55,base});
  }
 }
 if(!eye.inside&&!houseLevel(eye)){
  nodeCandidate(x,y,true);
  if(cam.fp){
   const u=Math.floor(eye.x),v=Math.floor(eye.y);
   for(let b=v-3;b<=v+3;b++)for(let a=u-3;a<=u+3;a++)nodeCandidate(a,b);
  }else if(drawingRelief){
   // Trace toward the camera through possible foliage above the clicked
   // ground. The hit itself comes from visible mesh triangles, not the
   // ground tile beneath the leaves or an oversized interaction ellipse.
   const floor=pt.surfaceHeight??reliefHeight(s,pt.x,pt.y);
   for(const h of [0,.60,1.30,2.15,3.25,4.55]){
    const q=reliefUnproject(s,cam,pt.px,pt.py,floor+h),u=Math.floor(q.x),v=Math.floor(q.y);
    for(let dy=-1;dy<=1;dy++)for(let dx=-1;dx<=1;dx++)nodeCandidate(u+dx,v+dy);
   }
  }else{
   for(let v=y-1;v<=y+CLASSIC_RESOURCE_ROWS;v++)for(let u=x-2;u<=x+2;u++)nodeCandidate(u,v);
  }
 }
 if(drawingRelief){
  const hits=[],loose=[],ray=reliefContactRay(s,cam,pt);
  const groundLimit=cam.fp?(pt.hit?pt.forward+.06:23):ray?.origin[2]-(pt.surfaceHeight??-Infinity)+.10;
  const rayLimit=ray?landscape3d.contactBoundary(s,ray,groundLimit):groundLimit;
  const rayPoint=t=>{const a=ray.origin,d=ray.direction;return reliefProject(cam,a[0]+d[0]*t,a[1]+d[1]*t,a[2]+d[2]*t);};
  const solidDepth=ray&&rayLimit<groundLimit-.02?rayPoint(rayLimit).depth:-Infinity;
  const addExact=(o,t)=>{
   const q=rayPoint(t);
   if(!q.behind)hits.push({o,d:0,depth:q.depth,exact:true});
  };
  const usable=(raw,o)=>authed(raw)&&canSeeGameTarget(eye,o)&&pointerRoomAllows(eye,o);
  for(const raw of candidates){
   const o={...raw,...interpolated.get(raw.id)};
   if(!pointerRoomAllows(eye,o,false)||landscape3d.contactPassesThrough(s,o)||!explored(me(),o.x,o.y)||!fogShown(cam.mist,o.x,o.y,2))continue;
   if((o.kind==='water'||o.kind==='ice')&&o.sel==='node'){
    const q=reliefProject(cam,o.x,o.y,realmVisualHeight(s,o,.055));
    if(o.base&&!q.behind&&q.depth>=solidDepth&&usable(raw,o))hits.push({o,d:1,depth:q.depth});
    continue;
   }
   const t=ray?landscape3d.contactDepth(s,ray,o,rayLimit):null;
   if(t!=null){
    if(Number.isFinite(t)){if(usable(raw,o))addExact(o,t);}
    else if(o.sel==='node'&&ray&&rayLimit>=groundLimit-.12){
     const q=reliefProject(cam,o.x,o.y,realmVisualHeight(s,o,.13));
     const d=resourceContactGrace(o.kind,pt.px,pt.py,q.x,q.y,q.pixelScale??cam.scale);
     if(Number.isFinite(d)&&!q.behind&&(!cam.fp||!pt.hit||q.forward<=pt.forward+.18)&&usable(raw,o))loose.push({o,d,depth:q.depth});
    }
    continue;
   }
   if(o.sel==='project'&&s.construction?.[o.id])continue;
   if(o.sel==='furniture'){
    const depth=furnitureRayDepth(s,cam,pt,o,furnitureFloorHeight(s,room,houseLevel(eye),o));
    if(Number.isFinite(depth)&&depth>=solidDepth&&(!cam.fp||!pt.hit||depth>=-pt.forward-.06)&&usable(raw,o))hits.push({o,d:0,depth,exact:true});
    continue;
   }
   if(o.sel==='node'){
    // A legacy spring on the browser edition is drawn as water only.
    if(o.kind==='spring'&&Math.hypot(o.x-pt.x,o.y-pt.y)<.37&&usable(raw,o)){
     const depth=reliefProject(cam,o.x,o.y,realmVisualHeight(s,o,.06)).depth;
     if(depth>=solidDepth)hits.push({o,d:1,depth});
    }
    continue;
   }
   const center=realmVisualHeight(s,o,['enemy','partner','person'].includes(o.sel)?.56:['door','building'].includes(o.sel)?.35:o.sel==='rescue'?(o.rescue?.state==='carried'?.60:.14):.14);
   const q=reliefProject(cam,o.x,o.y,center);
   if(q.behind||cam.fp&&pt.hit&&q.forward>pt.forward+o.r)continue;
   const r=Math.max(9,(q.pixelScale??cam.scale)*o.r),d=Math.hypot(pt.px-q.x,pt.py-q.y)/r;
   if(d<=1&&q.depth>=solidDepth&&usable(raw,o))hits.push({o,d,depth:q.depth});
  }
  hits.sort((a,b)=>Number(!!b.exact)-Number(!!a.exact)||(a.exact||cam.fp?b.depth-a.depth||a.d-b.d:a.d-b.d||b.depth-a.depth));
  // Objects in front of the ground (including a blocker the player
  // needs to harvest) win the ray hit. A wall cannot be clicked through.
  const plot=pt.hit&&rayLimit>=groundLimit-.12?constructionPlotHit(eye,pt,plots):null;
  const front=hits[0]?.o,snow=front&&!['water','ice'].includes(front.kind)||plot?null:snowClickTarget(eye,pt,rayLimit);
  const nearby=loose.sort((a,b)=>a.d-b.d||b.depth-a.depth)[0]?.o;
  return constructionNodeTarget((hits[0]?.exact?front:front?.sel!=='node'&&front?front:nearby??plot??snow??front)??null,
   [...hits.filter(h=>h.exact).map(h=>h.o),...loose.map(h=>h.o)]);
 }
 const visible=o=>explored(me(),o.x,o.y)&&fogShown(cam.mist,o.x,o.y,2)&&canSeeGameTarget(eye,o);
 const furnitureHits=fixtures.filter(o=>visible(o)&&furnitureSolidParts(o).some(part=>furnitureContains(part,pt.x,pt.y))&&pointerRoomAllows(eye,{...o,sel:'furniture'}))
  .sort((a,b)=>(b.z??0)-(a.z??0)||distance(a,pt)-distance(b,pt));
 if(furnitureHits.length)return {...furnitureHits[0],sel:'furniture',label:display(furnitureHits[0].item)};
 const hits=candidates.filter(o=>o.sel!=='furniture'&&!(o.sel==='project'&&s.construction?.[o.id])&&(o.sel==='node'&&o.kind!=='water'&&o.kind!=='ice'?visible(o)&&classicResourceContact(s,o,pt,cam,canvas.ownerDocument):
  (o.base||distance(o,pt)<=o.r)&&authed(o)&&visible(o))&&pointerRoomAllows(eye,o));
 const props=hits.filter(o=>o.sel!=='node').sort((a,b)=>distance(a,pt)/a.r-distance(b,pt)/b.r);
 const plants=hits.filter(o=>o.sel==='node'&&o.kind!=='water'&&o.kind!=='ice');
 // Classic paints resources in row order; a nearer foreground stamp is
 // preferable to an approximate circle around an unrelated ground target.
 plants.sort((a,b)=>b.y-a.y||b.x-a.x);
 let loose=null,best=Infinity;
 if(!plants.length&&(!props.length||props.every(o=>o.sel==='site'))){
  for(const o of candidates){
   if(o.sel!=='node')continue;
   const sx=cam.w*.5+(o.x-cam.x)*cam.scale,sy=cam.h*.5+(o.y-cam.y)*cam.scale;
   const d=resourceContactGrace(o.kind,pt.px,pt.py,sx,sy,cam.scale);
   if(d<best&&visible(o)&&pointerRoomAllows(eye,o)){loose=o;best=d;}
  }
 }
 return (props[0]&&props[0].sel!=='site'&&distance(props[0],pt)<props[0].r*.62?props[0]:plants[0])??
  loose??constructionPlotHit(eye,pt,plots)??props[0]??snowClickTarget(eye,pt)??hits.find(o=>o.kind==='water'||o.kind==='ice')??null;
}

createRealmHover({
 canvas,dialog:$('dialog'),
 control:el=>el?.closest?.('[data-item-popup],.character-crafting [data-object-preview],.pixel-item-popover')?null:
  realmControlCard(s,me(),el,{clock:$('phase')?.textContent}),
 map:(clientX,clientY)=>{
  if(!mode||!s||!me()||inspection||sheetBlocksMovement()||drag||placing||cam.fp)return null;
  const pt=screen({clientX,clientY});
  if(!Number.isFinite(pt.x+pt.y))return null;
  const eye={...me(),...interpolated.get(me().id)};
  const projected=mapPoint(eye.x,eye.y,.54);
  const hit=targetAt(pt)??(!cam.fp&&Math.hypot(pt.px-projected.x,pt.py-projected.y)<Math.max(5,cam.scale*.28)?{...eye,sel:'hero'}:null);
  if(hit?!fogShown(cam.mist,hit.x,hit.y,1):cam.fp&&!pt.hit||!fogShown(cam.mist,pt.x,pt.y,1)||!explored(me(),pt.x,pt.y))return null;
  return realmWorldCard(s,me(),hit,pt,{resourceNodeAt});
 }
});
let earthPress=null,earthPending=false,earthNext=0;
const isEarthBucket=k=>k==='bucket'||k==='dirtBucket';
function activeEarthTool(p){
 if(p.earthHands==='stowed')return null;
 const valid=k=>gearEquippedItem(p,k)?.durability>0||p.pack?.[k]>0;
 if(p.earthHands==='bucket'&&p.pack?.water>0)return 'bucket';
 if(p.earthHands==='dirtBucket'&&(p.pack?.[p.wetSoilBucket?'wetDirt':'dirt']>0||p.excavationCarry?.[p.wetSoilBucket?'wetDirt':'dirt']>0))return 'dirtBucket';
 if(p.earthHands==='pick'||p.earthHands==='shovel')return valid(p.earthHands)?p.earthHands:null;
 return valid('pick')?'pick':valid('shovel')?'shovel':null;
}
function cutTarget(eye,mode,aim,event){
 const ahead=excavationNeighbor(eye,aim);
 const feet=eye.excavationZ??groundHeight(s,eye.x,eye.y);
 const {x:px,y:py}=canvasPoint({x:event.x,y:event.y});
 const hit=drawingRelief?excavationRay(s,cam,cam.fp?cam.w*.5:px,cam.fp?cam.h*.5:py,feet):null;
 if(mode==='shovel'){
  const input=screen({clientX:event.x,clientY:event.y});
  const snow=snowClickTarget(eye,input);
  if(snow)return {x:snow.x,y:snow.y};
  const pt=hit??input;
  if(!Number.isFinite(pt.x+pt.y)||!hit&&cam.fp&&!pt.hit)return null;
  return {x:pt.x,y:pt.y,...(hit?{z:hit.z}:null)};
 }
 if(isEarthBucket(mode))return {};
 const [q,r]=ahead,top=s.fineEarth?.[hexKey(q,r)]?.n??0;
 if(hit&&terrainHex(hit.x,hit.y).every((v,i)=>v===ahead[i]))return {z:hit.z};
 const base=excavationLayer(s,q,r,top).z;
 // Where the pointer doesn't land on the adjacent hex, work its
 // nearest face at hand height. Don't swing above the top of the block.
 const target=Math.min(base-.0005,feet+.18);
 return {z:target};
}
function pulseEarth(t){
 const h=earthPress;
 if(!h||!mode||document.hidden||!gameplayControlsFree()||placing||guardKey||layoutEditor.active())return;
 const single=isEarthBucket(h.mode);
 if(activeEarthTool(me())!==h.mode||!single&&!shiftKeys.size){earthPress=null;return;}
 if(earthPending||t<earthNext){
  if(single){earthPress=null;thoughtNote('Wait a moment before pouring again.');}
  return;
 }
 if(!cam.fp){
  const b=canvas.getBoundingClientRect();
  if(h.x<b.left||h.x>b.right||h.y<b.top||h.y>b.bottom)return;
 }
 if(single)earthPress=null;
 const {eye,aim}=lookingAround(),target=cutTarget(eye,h.mode,aim,h);
 if(!target)return;
 earthPending=true;earthNext=t+1000;
 const first=h.first;h.first=false;
 void action({action:'excavate',mode:h.mode,aim,...target},!first)
  .finally(()=>{earthPending=false;});
}
function mapPress(e,isPointer=false){
 if(!placing&&guardPickActive()&&!e.sourceCapabilities?.firesTouchEvents)return;
 if(!mode||!gameplayControlsFree()||e.button!==0&&e.button!==1)return;
 if(cam.fp){
  if(e.button!==0)return;
  if(document.pointerLockElement!==canvas){
   if(placing)return requestLookLock();
   // A free cursor is inspection-only; it never attacks or gathers.
   const pt=screen(e),picked=targetAt(pt);
   if(picked||pt.hit&&Number.isFinite(pt.x+pt.y)&&explored(me(),pt.x,pt.y)&&fogShown(cam.mist,pt.x,pt.y,2)){
    const tile={sel:'ground',label:'Terrain',x:pt.x,y:pt.y,forceTerrain:true};
    inspectTarget(inspectionAt(pt,picked)??(picked??tile));markContact(picked);hud(true);
   }else clearInspection();
   return;
  }
 }
 updateMouseAim(e);
 if(e.button===0&&!placing&&s.directed){
  const held=activeEarthTool(me());
  if(e.shiftKey&&!e.altKey&&!e.ctrlKey&&!e.metaKey||isEarthBucket(held)){
   e.preventDefault();canvas.focus({preventScroll:true});drag=null;
   if(e.shiftKey&&!shiftKeys.size)shiftKeys.add('Shift');
   if(!held){thoughtNote('I need a pickaxe or shovel to work this ground.');return;}
   earthPress={mode:held,x:e.clientX,y:e.clientY,first:true};
   if(isPointer)canvas.setPointerCapture(e.pointerId);
   pulseEarth(performance.now());return;
  }
 }
 drag={x:e.clientX,y:e.clientY,cx:cam.x,cy:cam.y,travel:false,button:e.button,touch:e.pointerType==='touch'};
 if(e.button===1)e.preventDefault();
 if(isPointer)canvas.setPointerCapture(e.pointerId);
 else if(e.button===0&&!e.sourceCapabilities?.firesTouchEvents&&!continuesWorldClick(e)){if(!beginRangedMouse(e))beginHeldGather(e);}

}
canvas.addEventListener('mousedown',e=>{
 if(layoutEditor.active()){e.preventDefault();return;}
 if(e.button===2){
  if(!placing&&guardPickActive()&&!e.sourceCapabilities?.firesTouchEvents)return;
  if(!mode||!gameplayControlsFree())return;
  e.preventDefault();pointer={x:e.clientX,y:e.clientY};
  if(isPolygonZone(placing)){
   if(!placing.pending&&placing.points.length){placing.points.pop();hud();}
   return;
  }
  if(cancelPlacement()||cam.fp&&document.pointerLockElement!==canvas)return;
  blockInput('mouse',true);return;
 }
 mapPress(e);
});
canvas.addEventListener('contextmenu',e=>{if(mode)e.preventDefault();});
canvas.addEventListener('pointerdown',e=>{if(e.pointerType==='pen'&&!layoutEditor.active()){e.preventDefault();mapPress(e,true);}});
canvas.addEventListener('pointermove',e=>{
 if(layoutEditor.active())return;
 if(earthPress){earthPress.x=e.clientX;earthPress.y=e.clientY;}
 updateMouseAim(e);if(placing){cursor=screen(e);if(e.pointerType!=='touch')followFurniturePointer(cursor);}
});
function panByScreen(dx,dy,cx=cam.x,cy=cam.y){
 const b=canvas.getBoundingClientRect(),x=dx*cam.w/Math.max(1,b.width),y=dy*cam.h/Math.max(1,b.height);
 const v=drawingRelief?screenShift3d(cam,x,y):{x:x/cam.scale,y:y/cam.scale};
 pan=true;cam.x=cx-v.x;cam.y=cy-v.y;
}
window.addEventListener('pointermove',e=>{
 if(drag?.gatherHold&&e.pointerType==='mouse'){
  if(!(e.buttons&1))endHeldGather();
  else {
   drag.gatherHold.point={clientX:e.clientX,clientY:e.clientY};
   drag.gatherHold.modified=!!(e.altKey||e.ctrlKey||e.shiftKey||e.metaKey);
  }
 }
 if(cam.fp||!drag)return;
 const dx=e.clientX-drag.x,dy=e.clientY-drag.y;
 if(Math.hypot(dx,dy)>7)drag.travel=true;
 // A primary mouse drag never pulls the camera. Touch still pans since it
 // has no middle button; the window listener allows drags outside the map.
 if(drag.travel&&(drag.button===1||drag.touch)){
  updateMouseAim(e);
  panByScreen(dx,dy,drag.cx,drag.cy);
 }
});
canvas.addEventListener('auxclick',e=>{if(e.button===1&&mode)e.preventDefault();});
function lookingAround(){
 sample(performance.now());
 const hero=me(),eye=mode==='live'&&localPose?{...hero,...localPose,vision:hero.vision}:hero;
 const aim=aimHero(eye)??[eye.aimX??1,eye.aimY??0];
 return {eye,aim};
}
function inFront(eye,aim,x,y,reach){
 const dx=x-eye.x,dy=y-eye.y,d=Math.hypot(dx,dy);
 if(d>reach)return Infinity;
 // The exact tile under the hero has no meaningful bearing. Treat it as
 // a fallback, never ahead of a reachable object in the facing direction.
 if(d<.06)return reach+.06;
 return dx*aim[0]+dy*aim[1]>=d*.57?d:Infinity;
}
function canGather(kind,x,y,grassSlot=null){
 if(kind==='ice')return true;
 if(kind==='snowCover')return true;
 if(['water','spring'].includes(kind))return waterAt(s,x,y)>=1;
 const stock=resourceNodeAt(s,x,y,{grassSlot});
 if(grassSlot!=null)return stock?.kind==='grass'&&stock.amount>0;
 if(stock)return stock.amount>0||kind==='stump'||kind==='sapling';
 return !(['bush','stone'].includes(kind)&&s.nodes[cellKey(x,y)]?.ready>s.time);
}
function canGatherTarget(node){
 if(node.kind==='woodland')return (resourceForInstance(s,node.id)?.amount??0)>0;
 return canGather(node.kind,...(node.grassSlot!=null?[Math.floor(node.x),Math.floor(node.y),node.grassSlot]:node.id.split(',').map(Number)));
}
function nearbyResources(eye,aim){
 if(eye.inside||houseLevel(eye))return [];
 const found=[],reach=1.7;
 for(let y=Math.floor(eye.y-reach);y<=Math.floor(eye.y+reach);y++)for(let x=Math.floor(eye.x-reach);x<=Math.floor(eye.x+reach);x++){
  if(!explored(eye,x,y))continue;
  const id=cellKey(x,y),node=nodeAt(s,x,y),bare=!node||node==='clear';
  const kind=node==='spring'?'spring':looseWaterAt(s,x,y)>=1?'water':bare?(waterAt(s,x,y)>=1?'water':null):node;
  if(foliageVisible(cam)){
   const row=woodlandResourceAt(s,x,y);
   if(row){const d=inFront(eye,aim,row.x,row.y,reach);
    if(Number.isFinite(d)&&explored(eye,row.x,row.y)&&(s.realmSight!==1||realmCanSee(s,eye,row)))found.push({...row,id:resourceInstanceId(x,y,row),sel:'node',d});}
  }
  if(!kind)continue;
  const roots=kind==='grass'?resourceNodesAt(s,x,y):[kind==='water'?{x:x+.5,y:y+.5}:resourcePositionAt(s,x,y)];
  for(const at of roots){
   const d=inFront(eye,aim,at.x,at.y,reach);
   if(!Number.isFinite(d)||!explored(eye,at.x,at.y)||
      s.realmSight===1&&!realmCanSee(s,eye,at,{treeTarget:standingTimber(node)?id:null})||!canGather(kind,x,y,at.grassSlot))continue;
   found.push({x:at.x,y:at.y,id:resourceInstanceId(x,y,at),grassSlot:at.grassSlot,sel:'node',kind,label:display(kind),d});
  }
 }
 return found;
}
function frontActor(eye,aim){
 const weapon=WEAPONS[me().weapon],reach=(weapon?.range??1.4)+(weapon?.line==='ranged'&&eye.buffs?.eye>s.time?4:0);
 let best=null;
 for(const n of Object.values(s.foes)){
  if(n.dead||n.hp<=0||(eye.inside??null)!==(n.inside??null)||!matchingHouseFloor(eye,n))continue;
  const d=inFront(eye,aim,n.x,n.y,reach);
  if(!Number.isFinite(d)||best&&d>=best.d||!explored(eye,n.x,n.y)||s.realmSight===1&&!realmSneakVisible(s,eye,n))continue;
  best={...n,sel:'enemy',d};
 }
 return best;
}
function pointedPool(e,eye,point=null){
 const feet=eye.excavationZ??groundHeight(s,eye.x,eye.y);
 if(eye.inside||eye.fortWall||eye.ghost||eye.soulForm)return null;
 if(!Number.isFinite(eye.excavationZ)&&!cam.fp)return null;
 const pt=point??screen(e);
 let hit=null;
 if(drawingRelief)hit=excavationRay(s,cam,pt.px,pt.py,feet,{pool:true});
 else if(Number.isFinite(pt.x+pt.y)&&distance(eye,pt)<=1.22&&!excavationSolid(s,pt.x,pt.y,feet+.04)){
  const [q,r]=terrainHex(pt.x,pt.y),level=excavationLevel(s,q,r,feet+.04),water=excavationWaterLevel(s,q,r,level);
  if(water!=null)hit={...pt,z:water};
 }
 return hit&&distance(eye,hit)<=1.7&&explored(eye,hit.x,hit.y)?hit:null;
}
function scoopPointedPool(e,point=null){
 if(gatherPending)return false;
 const {eye,aim}=lookingAround(),hit=pointedPool(e,eye,point);
 if(!hit)return false;
 gatherPending=true;
 void action({action:'gather',mode:'scoop',target:cellKey(Math.floor(hit.x),Math.floor(hit.y)),aim,...hit})
  .then(ok=>{if(ok)thoughtNote('Drew 0.1 water from the tunnel pool.');}).finally(()=>{gatherPending=false;});
 return true;
}
async function gatherClick(node,aim,quiet=false,capture=null){
 if(gatherPending||guardKey)return false;
 gatherPending=true;
 try{
  if(node.kind==='snowCover'){
   const p=me(),shovel=p.earthHands==='shovel'&&activeEarthTool(p)==='shovel';
   if(!shovel&&!node.loose){if(!quiet)thoughtNote('Packed snow requires a shovel.');return false;}
   if(!shovel&&!snowHandAvailable(p)){if(!quiet)thoughtNote('I need a free hand to gather snow.');return false;}
   return await action({action:'excavate',mode:shovel?'snowShovel':'snowHand',x:node.x,y:node.y,aim},quiet,capture);
  }
  if(node.kind==='ice'){
   await action({action:'carryIceBlock',x:node.x,y:node.y,aim});return;
  }
  const mode=standingTimber(node.kind)||fallenTimber(node.kind)?'cut':rootedTimber(node.kind)||node.kind==='sapling'?'uproot':['water','spring'].includes(node.kind)?'scoop':undefined;
  const gathered=await action({action:'gather',target:node.grassSlot===1?node.id.slice(0,-2):node.id,aim,...(node.grassSlot!=null?{grassSlot:node.grassSlot}:{}),...(mode==='scoop'?{x:node.x,y:node.y}:{}),...(mode?{mode}:{})},quiet,capture);
  if(gathered&&!quiet){
   if(mode==='scoop'&&s.fineWaterVersion===1)thoughtNote('Drew 0.1 water.');
   else if(mode==='scoop'){
    const {draws,amount}=waterHarvestInfo(s,Math.floor(node.x),Math.floor(node.y));
    thoughtNote(draws?'Drew 0.1 water. '+amount.toFixed(1)+' left here.':'Drew the last 0.1 water from this tile.');
   }else thoughtNote('Gathered from '+node.label.toLowerCase()+'.');
  }
  return gathered;
 }finally{gatherPending=false;}
}
// A held press follows the pointer (the reticle in first person). Only
// aimed-at resources can gather; gaps and invalid targets pause the hold.
function heldGatherTarget(point){
 if(!point||!mode||document.hidden||!gameplayControlsFree()||placing||guardKey||touchInspect||
    layoutEditor.active()||hudDock.sheetVisible()||(!$('gameMenu').hidden&&!$('gameMenu').hasAttribute?.('data-hud-minimized'))||shiftKeys.size)return null;
 if(cam.fp?document.pointerLockElement!==canvas:document.elementFromPoint(point.clientX,point.clientY)!==canvas)return null;
 const p=me(),eye=mode==='live'&&localPose?localPose:p;
 if(!p||p.hp<=0||p.rest||p.rescue||p.ghost||realmIsSoul(p)||realmActionChannel(p)||channelAbort||
    eye.inside||houseLevel(eye)||isEarthBucket(activeEarthTool(p)))return null;
 const pt=screen(point);
 if(Object.keys(s.teardowns??{}).length&&teardownTarget(pt)?.job)return null;
 const node=targetAt(pt);
 if(node?.kind==='snowCover')return distance(eye,node)<=2.15&&
  (p.earthHands==='shovel'&&activeEarthTool(p)==='shovel'||node.loose>0&&snowHandAvailable(p))?node:null;
 if(node?.sel!=='node'||['sapling','ice'].includes(node.kind)||s.wildwoodVersion!==1&&rootedTimber(node.kind)||distance(eye,node)>1.7||
    !canGatherTarget(node))return null;
 if(node.kind==='water'&&s.fineEarth&&pointedPool(point,eye))return null;
 return node;
}
const heldGatherKey=node=>(rootedTimber(node.kind)?'stump':node.kind)+':'+node.id+(node.kind==='water'&&s.fineWaterVersion===1?':'+hexKey(...terrainHex(node.x,node.y)):'');
function endHeldGather(){
 if(drag?.gatherHold)drag.gatherHold=null;
}
function beginHeldGather(e){
 if(e.altKey||e.ctrlKey||e.shiftKey||e.metaKey)return;
 const point={clientX:e.clientX,clientY:e.clientY};
 // Leave quick clicks on the normal release path. This press only claims
 // the release once it has been held long enough over a valid resource.
 drag.gatherHold={point,modified:false,checkAt:performance.now()+145,retryAt:0,rejected:null,body:[me().id,me().life,me().clearanceMove].join('/')};
}
function pulseHeldGather(t){
 const hold=drag?.gatherHold;
 if(!hold||t<hold.checkAt)return;
 hold.checkAt=t+85;
 if(!mode||hold.body!==[me().id,me().life,me().clearanceMove].join('/')){endHeldGather();return;}
 if(hold.modified||gatherPending||t<hold.retryAt)return;
 const ready=(me().gatherReady??0)<=s.time+1e-8;
 // Once this is a gather gesture, skip hit-testing during the work cooldown.
 if(drag.gatherConsumed&&!ready)return;
 const node=heldGatherTarget(hold.point);
 if(!node){hold.rejected=null;return;}
 const target=heldGatherKey(node);
 if(hold.rejected&&hold.rejected.target!==target)hold.rejected=null;
 if(hold.rejected&&t<hold.rejected.until)return;
 if(!drag.gatherConsumed){
  drag.gatherConsumed=true;
  forgetWorldClick();canvas.focus({preventScroll:true});markContact(node);selected=null;hud(true);
 }
 // gatherReady is private to this seat and uses the authority's world
 // clock in solo and multiplayer; no speculative repeated requests.
 const snow=node.kind==='snowCover';
 if(!ready||snow&&(me().earthReady??0)>s.time+1e-8)return;
 const {eye,aim}=lookingAround(),d=distance(eye,node);
 if(d>(snow?2.15:1.7))return;
 hold.retryAt=t+(s.workPacing===1?150:1100);
 let reply=null;
 void gatherClick(node,d>.06?[(node.x-eye.x)/d,(node.y-eye.y)/d]:aim,true,value=>{reply=value;}).then(ok=>{
  // A refusal (full pack, missing tool, etc.) backs off only this target.
  // The next resource can work immediately after the normal pacing gate.
  if(!ok&&drag?.gatherHold===hold&&!/^Finish your current gathering action/i.test(reply?.message??''))
   hold.rejected={target,until:performance.now()+1200};
 });
}
let corpseDropPending=false;
function dropBodyWithAttack(aim){
 if(!me().carryIce&&!me().bodyCarry&&!me().carryingPlayerRole)return false;
 if(!corpseDropPending){
  corpseDropPending=true;
  void action({action:me().carryingPlayerRole?'rescueDrop':me().carryIce?'dropIceBlock':'dropCorpse',aim}).finally(()=>{corpseDropPending=false;});
 }
 return true;
}
function primaryCombat(aim,quiet=false){
 if(mode&&realmIsSoul(me()))return false;
 if(dropBodyWithAttack(aim))return true;
 if(mode&&spellMediaUI?.cast(aim?{aim,castAim:{dir:aim}}:undefined))return true;
 const spell=readiedAttackSpell();
 return action(spell?{action:'spell',spell,aim}:{action:'attack',aim,comboTap:true},quiet);
}
function primaryAction(picked,allowCombat=true){
 if(realmIsSoul(me())||me().hp<=0||me().rest||!allowCombat&&picked?.sel==='enemy')return false;
 if(allowCombat&&picked?.sel!=='node'&&dropBodyWithAttack())return true;
 if(guardKey)return;
 const {eye,aim}=lookingAround();
 if(picked?.sel==='node'){
  const d=distance(eye,picked);
  if(!eye.inside&&!houseLevel(eye)&&d<=(picked.kind==='snowCover'?2.15:1.7)){
   if(!canGatherTarget(picked)){thoughtNote('Nothing to gather from that tile right now.');return;}
   // A crown or boulder can be drawn above its root tile in Relief.
   // Use the root bearing for authoritative reach/facing checks.
   return gatherClick(picked,d>.06?[(picked.x-eye.x)/d,(picked.y-eye.y)/d]:aim);
  }
  if(!allowCombat)return thoughtNote('Move closer to gather this resource.');
 }
 if(!allowCombat)return false;
 if(mode&&spellMediaUI?.cast(aim?{aim,castAim:{dir:aim}}:undefined))return true;
 const foe=frontActor(eye,aim);
 if(picked?.sel==='enemy'&&foe&&s.combatRules===2)return primaryCombat(aim);
 const node=nearbyResources(eye,aim).filter(q=>!(foe&&q.kind==='grass')).sort((a,b)=>a.d-b.d)[0];
 if(node&&(!foe||node.d<foe.d))return gatherClick(node,aim);
 if(!allowCombat)return false;
 if(s.combatRules===2)return primaryCombat(aim);
 if(foe)return action({action:'attack',target:foe.id,aim});
}
function workedRoadAction(plan,pt,dig=false){
 if(plan.pending||!pt||!Number.isFinite(pt.x+pt.y)||cam.fp&&!pt.hit)return;
 if(activeEarthTool(me())!=='shovel'){hint('Equip a shovel to '+(dig?'excavate':'work')+' the road.');return;}
 plan.pending=true;
 const {aim}=lookingAround();let feedback;
 void action({action:'excavate',mode:dig?'shovel':'road',x:pt.x,y:pt.y,aim},true,res=>{feedback=res;}).then(ok=>{
  if(placing!==plan)return;
  if(!ok){hint(feedback?.message??'That hex could not be worked.');return;}
  const [q,r]=terrainHex(pt.x,pt.y);
  hint(dig?(workedRoadHex(s,q,r)?'Shoveled the worked layer. Keep digging to remove it completely.':'Worked road removed.'):
   'Road hex worked. Choose another nearby hex, or Esc to finish.');
 }).finally(()=>{plan.pending=false;});
}
function mapRelease(e){
 if(layoutEditor.active()||!drag||!mode||e.button!==drag.button)return;
 const press=drag;drag=null;
 if(press.gatherConsumed)return;
 if(me().livestockHandling&&press.touchMap){
  const target=targetAt(screen(e));
  if(target?.sel==='livestock'&&target.id===me().livestockHandling.id)return;
 }
 if(press.gatherHold&&!cam.fp&&document.elementFromPoint(e.clientX,e.clientY)!==canvas)return;
 const rect=canvas.getBoundingClientRect();
 if(cam.fp?!press.gamepad&&!press.touchMap&&document.pointerLockElement!==canvas:press.travel||press.button===1||e.clientX<rect.left||e.clientX>rect.right||e.clientY<rect.top||e.clientY>rect.bottom)return;
 if(interruptChannelFromInput())return;
 if(press.directTap)pointer={x:e.clientX,y:e.clientY};else if(!press.touch)updateMouseAim(e);
 canvas.focus({preventScroll:true});
 if(placing?.type==='musterGate'){musterGateAt(e);return;}
 if(placing?.type==='partyPing'){placePartyPing(screen(e));return;}
 if(placing?.type==='workedRoad'){workedRoadAction(placing,screen(e));return;}
 if(placing?.type==='teardown'){
  const pt=screen(e);
  if(placing.kind==='road'&&Number.isFinite(pt.x+pt.y)&&workedRoadHex(s,...terrainHex(pt.x,pt.y)))
   workedRoadAction(placing,pt,true);
  else clickTeardown(pt,placing);
  return;
 }
 if(placing){
  const pt=screen(e);
  if(cam.fp&&!pt.hit&&placing.type!=='furniture'){hint('Look at the ground to place the project.');return;}
  const plan=placing,x=Math.floor(pt.x)+.5,y=Math.floor(pt.y)+.5;
  if(plan.pending)return;
  if(plan.type==='dmPoint'){
   if(Number.isFinite(pt.x+pt.y)&&dialogContext===plan.buildSheet){
    dialogContext.dmPoint={x:Math.round(pt.x*20)/20,y:Math.round(pt.y*20)/20};finishBuildPlacement(plan);
    hint('Campaign location selected. Choose a tool and apply.');hud();return;
   }
   finishBuildPlacement(plan);return;
  }
  if(plan.type==='devPlayerMove'){
   plan.pending=true;cancelDeveloperMove.disabled=true;
   void action({action:'partyMovePlayer',targetRole:plan.targetRole,x:pt.x,y:pt.y}).then(ok=>{
    plan.pending=false;
    if(ok&&placing===plan){placing=null;cursor=null;placementPreview=null;}
    hud();
   });
   return;
  }
  if(plan.type==='soulVessel'){
   plan.pending=true;
   void action({action:'partySoulCreate',id:plan.id,targetRole:plan.targetRole,x:pt.x,y:pt.y,...(plan.profile?{profile:plan.profile,savedAt:plan.savedAt}:null)}).then(ok=>{
    plan.pending=false;
    if(ok&&placing===plan){placing=null;rotatingPlacement=null;hud();}
   });
   return;
  }
  if(plan.type==='furniture'){
   if(press.directTap&&!press.gamepad&&furnitureAxisEnabled(plan)){
    plan.anchor=null;plan.pinScreen=null;plan.probe=null;
    const candidate=furnitureCandidate(plan,pt,true);
    pinFurniture(plan,candidate);hud();
   }else confirmFurniturePlacement(plan,pt);
   return;
  }
  if(isPolygonZone(plan)){
   const livestock=plan.type==='livestockZone',pos=livestock?{x:Math.round(pt.x*20)/20,y:Math.round(pt.y*20)/20}:{x,y};
   if(!Number.isFinite(pos.x+pos.y))return;
   if(plan.points.length>=12){hint(polygonZoneName(plan)+' can have up to 12 corner flags. Undo removes the last one.');return;}
   if(plan.points.some(p=>distance(p,pos)<(livestock?.85:.24))){hint('That corner already has a flag. Use Finish zone to close the outline.');return;}
   const banner=s.buildings[plan.id];
   if(!banner||distance(banner,pos)>(livestock?24:18)||territoryAt(s,pos.x,pos.y)!==plan.id||!explored(me(),pos.x,pos.y)){
    hint(livestock?'Mark corners on explored, claimed ground within 24 tiles of this flag.':'Place market flags on explored, claimed ground within 18 tiles of your banner.');return;
   }
   plan.points.push(pos);hud();return;
  }
  if(plan.type==='fortification'){
   const info=inspectPlacement(plan,pt);
   if(!info.ok){hint(info.reason);return;}
   plan.pending=true;
   action({action:'fortification',type:plan.fortType,x:pt.x,y:pt.y}).then(ok=>{
    plan.pending=false;if(ok&&finishBuildPlacement(plan)){hud();hint('Staked '+FORT_PROJECTS[plan.fortType].name+'. Deliver materials and work beside the wall, or assign a Builder.');}
   });
   return;
  }
  let needsClearing=false;
  if(plan.type!=='wall'){
   const test=inspectPlacement(plan,pt);
   if(!test.ok){hint(test.reason);return;}
   needsClearing=!!test.clearance;
  }
  if(['road','wall'].includes(plan.type)&&!plan.start){plan.start=pt;placementPreview=null;hint('Choose the '+plan.type+' endpoint.');hud();return;}
  plan.pending=true;
  const order=['road','wall'].includes(plan.type)?{action:plan.type,...roadChoice(plan,pt)}:{action:'build',type:plan.type,x:pt.x,y:pt.y,...(Number.isFinite(plan.angle)?{angle:plan.angle}:{}),...(plan.factionName?{factionName:plan.factionName,factionColor:plan.factionColor}:{}),...(plan.civicHome?{civicHome:true}:{})};
  action(order).then(ok=>{
   plan.pending=false;
   if(!ok||!finishBuildPlacement(plan))return;
   hint(needsClearing?'Site staked. You can unload materials now. Clear the red-marked obstructions before building.':s.retribution?'Staked for free. Click the active site to unload materials or stand beside it to build.':['road','wall'].includes(plan.type)?display(plan.type)+' order placed. A resident will carry out the work.':usesConstruction(s)?display(plan.type)+' site staked. Stand beside it to work.':display(plan.type)+' built.');
  });
  return;
 }
 if(me().soulForm){if(press.directTap)void trySoulVessel(screen(e));return;}
 // Marked worksites share the normal click, tap and pad-confirm paths.
 if(!touchInspect&&!e.shiftKey&&!e.altKey&&!e.ctrlKey&&!e.metaKey&&Object.keys(s.teardowns??{}).length&&clickTeardown(screen(e)))return;
 if(press.directTap){
  // Short touch taps retain world actions and attacks, not inspection.
  const touch=press.touchMap===true;
  if(touch&&touchInspect){pointer=null;return;}
  const point=screen(e),x=Math.floor(point.x),y=Math.floor(point.y);
  const target=!touchInspect?targetAt(point):null;
  if(!target&&(!fogShown(cam.mist,x+.5,y+.5,2)||!explored(me(),x,y))){
   if(!touch)clearInspection();selected=null;pointer=null;hud(true);
   if(!touch)return thoughtNote('Move closer to this tile to interact.');
   return;

  }
  const tile={sel:'ground',label:'Terrain',x:point.x,y:point.y,forceTerrain:true};
  if(touchInspect){touchInspect=false;selected=tile;return open('terrain',tile);}
  if((target?.sel==='livestock'||target?.sel==='furniture'&&target.item==='furn_feedTrough')&&
     (me().earthHands==='bucket'||heldAnimalItem(me())?.item)&&distance(me(),target)<=1.7){
   selected=target;hud(true);return void useSelected();
  }
  if(!guardKey&&me().hp>0&&(me().earthHands==='bucket'&&me().pack?.water>0||
     me().earthHands==='dirtBucket'&&(me().pack?.[me().wetSoilBucket?'wetDirt':'dirt']>0||me().excavationCarry?.[me().wetSoilBucket?'wetDirt':'dirt']>0))){
   const {aim}=lookingAround();return void action({action:'excavate',mode:me().earthHands,aim});
  }
  if((!target||target.kind==='water')&&s.fineEarth&&!guardKey&&me().hp>0&&scoopPointedPool(e))return;
  const picked=target;markContact(picked);
  if(!touch&&!cam.fp)inspectTarget(inspectionAt(point,picked)??tile);
  selected=picked??(touch?null:tile);hud(true);
  if(me().hp<=0)return;
  if(picked?.sel==='node'){
   if(guardKey)return;
   const {eye,aim}=lookingAround(),d=distance(eye,picked);pointer=null;
   if(d>(picked.kind==='snowCover'?2.15:1.7)||eye.inside||houseLevel(eye))return thoughtNote('Move closer to gather this resource.');
   if(!canGatherTarget(picked))return thoughtNote('Nothing to gather here right now.');
   return gatherClick(picked,d>.06?[(picked.x-eye.x)/d,(picked.y-eye.y)/d]:aim);
  }
  if(picked?.sel==='enemy'){
   if(me().elementalMode)return; // The held touch casting control owns its press/release.
  if(guardKey||(!me().carryIce&&dropBodyWithAttack()))return;
   const foe=s.foes[picked.id];
   if(!foe||foe.hp<=0||foe.dead)return;
   const {eye,aim:prior}=lookingAround(),dx=foe.x-eye.x,dy=foe.y-eye.y,d=Math.hypot(dx,dy);
   const aim=d>.02?[dx/d,dy/d]:prior;
   pointer=null;localAim=aim;
   if(dropBodyWithAttack(aim))return;
   if(s.combatRules===2)return void primaryCombat(aim);
   return void action({action:'attack',target:foe.id,aim});
  }
  if(picked)return void useSelected();
  pointer=null;
  return;
 }
 if(touchInspect){
  if(e.button!==0||e.sourceCapabilities?.firesTouchEvents||e.shiftKey)return;
  if(!continuesWorldClick(e)||worldClick.id!=='inspect-terrain'){forgetWorldClick();rememberWorldClick(e,'inspect-terrain',null);return;}
  forgetWorldClick();touchInspect=false;
  const pt=screen(e);if(Number.isFinite(pt.x+pt.y)&&explored(me(),pt.x,pt.y)&&fogShown(cam.mist,pt.x,pt.y,2))open('terrain',{x:pt.x,y:pt.y});return;
 }
 if(e.shiftKey)return;
 if(press.touch){
  const pt=screen(e),tile={sel:'ground',label:'Terrain',x:pt.x,y:pt.y};
  selected=targetAt(pt)??tile;markContact(selected);inspectTarget(inspectionAt(pt,selected.sel==='ground'?null:selected)??tile);
  hud(true);
  if(selected?.sel==='node')void primaryAction(selected);
  return;
 }
 if(guardKey||e.button!==0||e.sourceCapabilities?.firesTouchEvents)return;
 const point=screen(e),picked=targetAt(point);
 const tile={sel:'ground',label:'Terrain',x:point.x,y:point.y,forceTerrain:true};
 const id=picked?JSON.stringify([picked.sel,picked.id,picked.kind]):'terrain';
 const inspect=!cam.fp&&continuesWorldClick(e)&&worldClick.id===id;
 forgetWorldClick();
 markContact(picked);
 if(inspect){
  const target=inspectionAt(point,picked);
  const visible=Number.isFinite(point.x+point.y)&&(!cam.fp||point.hit)&&explored(me(),point.x,point.y)&&fogShown(cam.mist,point.x,point.y,2);
  inspectTarget(target??(visible?tile:null));
  return;
 }
 if(inspection&&(inspection.ref.sel!==picked?.sel||inspection.ref.id!==picked?.id))clearInspection();
 const next=e.altKey?(picked??tile):picked?.sel==='node'?null:picked;
 if(next||selected){selected=next;hud(true);}
 // A quick action waits just long enough to distinguish it from inspection.
 // Keyboard, touch and hold-to-gather do not wait for a second click.
 let run=null;
 if(!e.altKey){
  const use=['building','drop','corpse','bodyCart','ballista','site','project','bed','furniture','rescue','livestock'].includes(picked?.sel)||picked?.sel==='door'&&s.buildings[picked.id]?.door?.locked;
  const mayScoop=(!picked||picked.kind==='water')&&s.fineEarth&&me().hp>0&&(cam.fp||Number.isFinite(me().excavationZ));
  if(use||mayScoop||picked?.sel==='node')run=()=>{
   if(selected!==next)return;
   if(mayScoop&&scoopPointedPool(e,point))return;
   if(use)void useSelected();
   else if(picked?.sel==='node')void primaryAction(picked,false);
  };
 }
 rememberWorldClick(e,id,run);
}
window.addEventListener('mouseup',e=>{if(e.button===0)earthPress=null;if(e.button===2)blockInput('mouse',false);else if(!releaseRangedMouse(e))mapRelease(e);});
canvas.addEventListener('pointerup',e=>{if(e.pointerType==='pen'){earthPress=null;mapRelease(e);}});
canvas.addEventListener('pointercancel',()=>{cancelRangedMouse();forgetWorldClick();earthPress=null;drag=null;pointer=null;blockInput('mouse',false);});
window.addEventListener('blur',()=>{cancelRangedMouse();forgetWorldClick();});
document.addEventListener('visibilitychange',()=>{if(document.hidden){cancelRangedMouse();forgetWorldClick();}});
canvas.addEventListener('pointerleave',()=>{pointer=null;if(!cam.fp&&drag?.gatherHold)drag.gatherHold.point=null;});
for(const type of ['keydown','keyup'])window.addEventListener(type,e=>{
 if(drag?.gatherHold&&['Alt','Control','Meta','Shift'].includes(e.key))
  drag.gatherHold.modified=!!(e.altKey||e.ctrlKey||e.shiftKey||e.metaKey);
},true);
const canToggleTouchBlock=()=>!!mode&&!document.hidden&&!placing&&gameplayControlsFree()&&(!!rangedMouseHold||!(!$('gameMenu').hidden&&!$('gameMenu').hasAttribute?.('data-hud-minimized')))&&
 s.combatRules===2&&me().hp>0&&me().stamina>0&&!me().rest&&!me().rescue&&!me().ghost&&!realmIsSoul(me())&&(!realmActionChannel(me())||!!me().elementalChannel);
$('block').addEventListener('pointerdown',e=>{if(e.button===0&&(rangedMouseHold||rangedReleasePending)){e.preventDefault();e.stopImmediatePropagation();cancelRangedMouse();}},true);
const blockControl=bindRealmBlockButton($('block'),{
 guard:blockInput,active:()=>guardInputs.has('touch-block'),canToggle:canToggleTouchBlock
});
cancelBlockTap=()=>blockControl.cancelTap();
function targetNow(){
 if(!selected)return null;
 if(selected.sel==='teardown'){
  const q=selected.kind==='building'?s.buildings[selected.id]:selected;
  const job=q&&teardownAt(s,q.x,q.y,selected.kind);
  return job?{...selected,x:q.x,y:q.y,job,site:q}:null;
 }
 if(selected.sel==='furniture'){
  const b=s.buildings[selected.inside],hero=me();
  const f=b&&hero.inside===b.id?listFurniture(s,b,houseLevel(hero)).find(o=>o.id===selected.id):
   !hero.inside?outdoorFurnitureView(s.outdoorFurniture?.[selected.id])??npcYardFixture(s,selected.id):null;
  return f?{...selected,...f}:null;
 }
 if(selected.sel==='corpse'&&(!s.drops[selected.id]?.corpse||!corpseOnGround(s.drops[selected.id])))return null;
 if(selected.sel==='bodyCart'){
  const c=bodyCartViews(s,interpolated).find(x=>x.id===selected.id);return c?{...c,sel:'bodyCart',label:'Handcart'}:null;
 }
 if(selected.sel==='project'&&s.retribution){const j=workSite(s,selected.id);return j?{...selected,...j}:null;}
 if(selected.sel==='door'){const b=s.buildings[selected.id];return b&&!architectureDoorless(b)&&realmSecretDoorKnown(s,me(),b)&&!houseLevel({...me(),...interpolated.get(me().id)})?{...selected,...doorPoint(b),door:b.door}:null;}
 if(selected.sel==='rescue'){const q=s.players[selected.role];return q?.rescue&&matchingHouseFloor({...me(),...interpolated.get(me().id)},q)?{...selected,...q}:null;}
 if(selected.sel==='partner'){const q=Object.values(s.players).find(v=>v.id===selected.id);return q&&matchingHouseFloor({...me(),...interpolated.get(me().id)},q)?{...selected,...q}:null;}
 if(selected.sel==='livestock'){const n=livestockAnimal(s,selected.id);return n&&!n.dead?{...selected,...n}:null;}
 const d={enemy:s.foes,building:s.buildings,drop:s.drops,corpse:s.drops,person:s.people,ballista:s.ballistae}[selected.sel]?.[selected.id];
 return d?matchingHouseFloor({...me(),...interpolated.get(me().id)},d)?{...selected,...d}:null:selected;
}
function visualRoom(){const v=interpolated.get(me().id)??me();return roomAt(s,v.x,v.y);}
function nearbyDoor(){
 const p=interpolated.get(me().id)??me();
 if(houseLevel(p))return null;
 return Object.values(s.buildings).find(b=>b.type!=='flag'&&!architectureDoorless(b)&&b.hp>0&&distance(p,doorPoint(b))<=1.13&&realmSecretDoorKnown(s,me(),b));
}
async function attack(quiet=false,comboTap=false){
 if(mode&&realmIsSoul(me()))return false;
 if(layoutEditor.active()||dropBodyWithAttack())return;
 if(mode&&spellMediaUI?.cast())return true;
 const a=targetNow(),door=a?.sel==='door'?s.buildings[a.id]:!a&&!s.combatRules?nearbyDoor():null;
 if(s.combatRules===2){
  if(door)return action({action:'attack',door:door.id,comboTap},quiet);
  const p=me(),eye=mode==='live'&&localPose?localPose:p;
  const aimedGun=Object.values(s.ballistae).some(b=>b.role===p.role&&b.aim&&distance(eye,b)<1.4);
  if(!aimedGun&&WEAPONS[p.weapon]?.line==='magic')return primaryCombat(undefined,quiet);
  return action({action:'attack',comboTap},quiet);
 }
 if(door)return action({action:'door',id:door.id,mode:'strike'},quiet);
 if(a?.sel==='enemy')return action({action:'attack',target:a.id},quiet);
 if(!quiet)hint('Select a hostile creature or door first.');return false;
}
function startHeldAttack(){
 if(heldAttack||rangedMouseHold)return;
 if(beginArcheryHold('key'))return;
 const p=me();
 // Space can still put an object down, but holding it must not swing
 // immediately afterward or transfer the press to a new body.
 if(p.carryIce||p.bodyCarry||p.carryingPlayerRole){void attack(true);return;}
 const now=performance.now();
 heldAttack={id:p.id,life:p.life,next:now+90};
 // Physical key transitions count independently from the hold pulse. A held
 // key never sends another combo tap, even if the OS repeats the key event.
 void attack(true,true);
}
function pulseHeldAttack(t){
 const hold=heldAttack;
 if(!hold)return;
 const p=mode?me():null;
 if(!p||p.id!==hold.id||p.life!==hold.life||p.hp<=0||p.rest||p.rescue||realmIsSoul(p)||
    p.carryIce||p.bodyCarry||p.carryingPlayerRole||realmActionChannel(p)||placing||
    document.hidden||!gameplayControlsFree()||(!$('gameMenu').hidden&&!$('gameMenu').hasAttribute?.('data-hud-minimized'))){
  heldAttack=null;return;
 }
 if(heldAttackPending||t<hold.next||guardKey||p.guardHeld||combatPresentation.busy()||
    ((p.nextHit??0)>s.time&&!(p.subclassExtraPrimaryUntil>s.time))||(p.combatCue?.contactEnd??0)>s.time)return;
 // Use snapshot/simulation readiness, not the OS key-repeat rate.
 heldAttackPending=true;
 hold.next=t+90;
 void attack(true).then(ok=>{
  if(ok!==true&&heldAttack===hold)hold.next=Math.max(hold.next,performance.now()+440);
 }).finally(()=>{heldAttackPending=false;});
}

const interactionReach={boat:3.3,livestock:1.65,rescue:2.2,furniture:2.3,bed:.83,project:2.75,door:1.2,building:2.4,drop:1.7,corpse:1.7,bodyCart:1.85,person:2.2,partner:1.8,ballista:1.4,node:1.7,site:2.4,enemy:2};
const keyboardInteraction=new Set(['boat','livestock','door','person','partner','bed','corpse','bodyCart','furniture','rescue']);
const conversationTarget=a=>!!a&&['person','partner','rescue'].includes(a.sel);
const furnitureTarget=a=>a&&(a.sel==='furniture'||a.sel==='bed');
function pointedInteraction(){
 if(cam.fp)return targetAt(screen({}));
 if(!pointer)return null;
 const rect=canvas.getBoundingClientRect();
 if(pointer.x<rect.left||pointer.x>=rect.right||pointer.y<rect.top||pointer.y>=rect.bottom)return null;
 return targetAt(screen({clientX:pointer.x,clientY:pointer.y}));
}
function interactionFacing(eye,aim,a,reach){
 if(!a)return Infinity;
 const dx=a.x-eye.x,dy=a.y-eye.y,gap=Math.hypot(dx,dy);
 return gap>=.06&&gap<=reach&&dx*aim[0]+dy*aim[1]>=gap*.82?gap:Infinity;
}
// A stock-counter or furnishing interaction must not trap a character in
// a room. The actual current room's known door wins when faced within reach.
function facingInteriorDoor(eye,aim){
 const b=eye.inside&&s.buildings[eye.inside];
 if(!b?.hp||b.type==='flag'||b.type==='well'||architectureDoorless(b)||b.door?.hp===0||houseLevel(eye)||eye.houseRamp!=null)return null;
 const door={...doorPoint(b),sel:'door',id:b.id,label:'Door'};
 return Number.isFinite(interactionFacing(eye,aim,door,interactionReach.door))&&canSeeGameTarget(eye,door)?door:null;
}
function reachableInteraction(eye,aim,a){
 if(a?.sel==='person'&&(!(s.people[a.id]?.hp>0)||s.people[a.id].bed))return false;
 return !!a&&(keyboardInteraction.has(a.sel)||!eye.inside&&a.sel==='building'&&canReachWell(s,eye,s.buildings[a.id]))&&
  Number.isFinite(interactionFacing(eye,aim,a,interactionReach[a.sel]))&&pointerRoomAllows(eye,a)&&canSeeGameTarget(eye,a);
}
function interactionTarget(eye,aim,{peopleOnly=false}={}){
 if(realmIsSoul(me()))return null;

 let best=null;
 const consider=(o,sel,reach,extra={})=>{
  if(!o||(s.realmSight===1?!canSeeGameTarget(eye,{...o,...extra,sel}):!realmSneakVisible(s,eye,o)))return;
  const d=interactionFacing(eye,aim,o,reach);
  if(!Number.isFinite(d))return;
  // Prefer the person nearest the line of sight, then the nearer person.
  const alignment=((o.x-eye.x)*aim[0]+(o.y-eye.y)*aim[1])/d;
  const score=peopleOnly?(1-alignment)*4+d*.08:d;
  if(!best||score<best.score)best={...o,sel,...extra,d,score};
 };
 for(const n of Object.values(s.people))if(n.hp>0&&!n.bed&&(eye.inside??null)===(n.inside??null)&&matchingHouseFloor(eye,n))consider(n,'person',2.2);
 for(const q of Object.values(s.players))if(q.role!==role&&(q.hp>0||q.rescue)&&!q.ghost&&(!q.offline||q.rescue)&&
  (eye.inside??null)===(q.inside??null)&&matchingHouseFloor(eye,q)){
  if(!realmSneakVisible(s,eye,q))continue;
  const sel=q.rescue?'rescue':'partner';
  consider(q,sel,1.8);
 }
 if(peopleOnly)return best;
 for(const d of Object.values(s.drops))if(canReachCorpse(s,eye,d))consider(d,'corpse',1.7,{label:corpseName(eye,d)});
 for(const n of livestockAnimals(s))if((eye.inside??null)===(n.inside??null)&&matchingHouseFloor(eye,n))consider(n,'livestock',1.65,{label:LIVESTOCK[n.animal]?.name??'Livestock'});
 for(const c of Object.values(s.boats??{}))if(boatSpec(c)&&!eye.inside)consider(c,'boat',boatSpec(c).length*.5+1.3,{label:boatSpec(c).name});
 for(const c of bodyCartViews(s,interpolated))if(canReachBodyCart(s,eye,c))consider(c,'bodyCart',1.85,{label:'Handcart'});
 if(!eye.inside&&!houseLevel(eye))for(const b of Object.values(s.buildings))
  if(b.hp>0&&b.type==='flag'&&b.estateUnclaimed)consider(b,'building',2.4,{label:'Vacant banner'});
 if(!houseLevel(eye)){
  for(const b of Object.values(s.buildings))if(b.hp>0&&b.type!=='flag'&&!architectureDoorless(b)&&b.door?.hp!==0){
   if(eye.inside&&b.id!==eye.inside)continue;
   if(b.type==='well'){if(!eye.inside&&canReachWell(s,eye,b))consider(b,'building',1.72,{label:'Well'});}
   else consider(doorPoint(b),'door',1.2,{id:b.id});
  }
 }
 return best;
}
const playerStallPanel=installPlayerStallPanel(canvas,{
 read:()=>mode?realmPlayerStallView(s,me()):null,canUse:()=>!layoutEditor.active()&&!placing&&!me().rescue,
 act:a=>action(a,false,res=>playerStallPanel.record(res?.message)),panelMemory
});
layoutEditor.register(playerStallPanel.element,'marketStall');
function nearLivestockGate(p){
 if(!mode||p.hp<=0||p.inside||p.ghost||p.rescue||houseLevel(p))return null;
 const flag=territoryAt(s,p.x,p.y),b=flag&&s.buildings[flag],z=b?.livestockZone;
 if(!z||!canBuildProperty(s,p,b)&&!canInteractProperty(s,p,b))return null;
 return [z.gate,z.pending?.gate].filter(g=>g?.id&&s.walls?.[g.id]?.gate&&distance(p,g)<=1.5)
  .sort((a,b)=>distance(p,a)-distance(p,b))[0]??null;
}
async function interact(){
 if(layoutEditor.active()||me().rescue)return;
 if(isPolygonZone(placing)){
  const plan=placing;
  if(plan.pending)return;
  if(plan.points.length<3){hint('Place at least three corner flags first.');return;}
  plan.pending=true;
  let response=null;
  const ok=await action({action:plan.type,flag:plan.id,points:plan.points.map(p=>({...p}))},false,res=>{response=res;});
  plan.pending=false;
  if(ok&&finishBuildPlacement(plan)){
  if(plan.type==='livestockZone'){
   if(mode==='solo')put(KEY,s);
   hint((response?.message??'Livestock zone marked.')+' Check the flag for progress.');
  }else hint(response?.message??'Market zone founded. Merchants will pitch their stalls during the day.');
  hud();
 }
  return;
 }
 if(placing)return;
 if(realmIsSoul(me()))return trySoulVessel();
 if(me().boatCarry){const {eye,aim}=lookingAround(),d=BOATS[me().boatCarry],at=pointer&&!cam.fp?screen({clientX:pointer.x,clientY:pointer.y}):null,forward={x:eye.x+aim[0]*(d.length*.5+1),y:eye.y+aim[1]*(d.length*.5+1)};const q=at&&Number.isFinite(at.x+at.y)&&distance(eye,at)<=d.length*.5+2.25&&distance(eye,at)>.35?at:forward;return action({action:'boat',op:'launch',x:q.x,y:q.y,angle:Math.atan2(aim[1],aim[0])});}
 if(me().boatId&&s.boats?.[me().boatId])return open('boat',me().boatId);
 if(me().livestockMount)return action({action:'husbandry',op:'handle',id:me().livestockMount});
 const {eye,aim}=lookingAround(),candidate=pointedInteraction();
 const pointed=reachableInteraction(eye,aim,candidate)?candidate:null;
 const indoors=!!eye.inside;
 const bed=s.retribution&&heroBed(s,eye);
 if(me().carryingPlayerRole&&Number.isFinite(interactionFacing(eye,aim,bed,.83)))return action({action:'rescueBed'});
 // Resolve the real door before the broad vendor-counter reach check.
 // Facing away from it still permits usual face-to-face talk and services.
 const roomDoor=facingInteriorDoor(eye,aim);
 if(roomDoor)return useTarget(roomDoor,true);
 if(indoors){
  // An explicit point at furniture counts; standing near furniture or
  // having a person selected from earlier does not override current facing.
  const person=conversationTarget(pointed)?pointed:interactionTarget(eye,aim,{peopleOnly:true});
  if(person)return useTarget(person);
  if(furnitureTarget(pointed))return useTarget(pointed);
 }
 if(heldAnimalItem(me(),null,'compost'))return action({action:'husbandry',op:'handleGround'});
 if(playerStallPanel.interact())return;
 const w=warControls();
 if(w?.camp?.nearBell&&!w.rts&&!indoors&&Number.isFinite(interactionFacing(eye,aim,w.camp.bell,1.8)))return open('warCamp');
 const animalGate=nearLivestockGate(me());
 if(Number.isFinite(interactionFacing(eye,aim,animalGate,1.5)))return action({action:'livestockZoneGate',id:animalGate.id});
 const gate=warNearestGate(s,me());
 const chosenGateCaptain=w?.access?.policy?.captain;
 if(chosenGateCaptain&&pointed?.sel==='person'&&pointed.id===chosenGateCaptain)return talkTo(chosenGateCaptain);
 if(me().hp>0&&Number.isFinite(interactionFacing(eye,aim,gate,1.65))){
  const entry=w?.access?.gate;
  if(entry?.id===gate.id&&entry.guard&&!entry.inside&&!entry.isLeader&&!entry.enemy){
   return action({action:'warCampGate',id:gate.id},true).then(ok=>{if(ok)open('fieldCampEntry',gate.id);});
  }
  return action({action:'warCampGate',id:gate.id});
 }
 const a=pointed??interactionTarget(eye,aim);
 if(a?.sel==='rescue')return useTarget(a);
 if(!a&&w?.camp?.nearSupply&&Number.isFinite(interactionFacing(eye,aim,w.camp.supplyAt,3)))return open('warCamp');
 if(!a){const feed=heldAnimalItems(me()).find(o=>livestockFeedItem(o.item));if(feed)return action({action:'husbandry',op:'dropHand',hand:feed.hand});}
 if(!a){hint(indoors?'Face someone to talk, or point directly at furniture or a door. Search the area is in your quick controls.':'Face an object to use it, or choose Search the area in your quick controls to find loose belongings.');return;}
 return useTarget(a,true);
}
function useSelected(){
 if(placing)return;
 if(realmIsSoul(me()))return trySoulVessel();
 const a=targetNow();
 if(!a){
  if(!me().inside&&(warControls()?.camp?.nearBell||warNearestGate(s,me())))return interact();
  hint('Click the object you want to use, or press E to talk or open a door.');return;
 }
 if(a.kind==='snowCover')return open('terrain',a);
 if(a.sel==='ground'){
  const camp=warControls()?.camp;
  return camp?.nearSupply&&distance(a,camp.supplyAt??camp)<.8?open('warCamp'):open('terrain',a);
 }
 if(a.sel==='teardown')return workTeardown(a);
 const {eye}=lookingAround();
 const plot=a.sel==='project'&&s.construction?.[a.id];
 // Open the existing panel within the normal interaction reach from the
 // lot edge. Authority still checks distance/permissions for actual work.
 const reach=(interactionReach[a.sel]??0)+(plot?constructionLotRadius(plot):0);
 if(distance(eye,a)>reach){thoughtNote('Move closer to use '+a.label.toLowerCase()+'.');return;}
 if(a.sel==='drop'&&s.drops[a.id]&&!s.drops[a.id].iceBlock&&!s.drops[a.id].carryPack&&canTakeDrop(s,me(),s.drops[a.id]))return open('groundPile',a.id);
 return useTarget(a);
}
const pCrook=p=>p.earthHands==='shepherdCrook';
function farmStatusView(){return mode==='solo'?realmFarmPanel(s,me()):s.husbandry?.management;}
function farmBreedingDesk(b){
 const p=me(),owner=p.id+'@'+(p.life??0);
 if(p.inside!==b.id)return '';
 const nearby=livestockAnimals(s).filter(n=>n.owner===owner&&n.inside===b.id&&n.shelter===b.id&&n.stage==='adult'&&distance(p,n)<=1.65);
 if(!nearby.length)return '';
 const label=n=>n.nickname??(LIVESTOCK[n.animal]?.name??'Livestock')+' '+n.id;
 const rows=nearby.slice(0,8).map(n=>{
  const mates=nearby.filter(q=>q!==n&&q.animal===n.animal&&q.sex!==n.sex);
  const pair=mates.length||n.breedingMate?'<label>Breeding match <select aria-label="Match for '+esc(label(n))+'"><option value="none">No designated mate</option>'+
   mates.map(q=>'<option value="'+esc(q.id)+'"'+(q.id===n.breedingMate?' selected':'')+'>'+esc(label(q))+'</option>').join('')+
   '</select></label>'+button('Record match',{act:'livestockAction',op:'pair',id:n.id,select:'yes'}):'';
  return '<div class="row" data-farm-control><span>'+esc(label(n))+'</span>'+pair+
   button(n.breeding===false?'Allow pairing':'Pause pairing',{act:'livestockAction',op:'breeding',id:n.id})+'</div>';
 }).join('');
 return '<section><h4>Breeding records at the work area</h4><p>Bring both animals inside. Their health, needs, and family history still determine eligibility.</p>'+rows+'</section>';
}
function animalCounter(b,processing=false){
 if(s.husbandry?.version!==1||!b)return '';
 const p=me(),owner=p.id+'@'+(p.life??0),now=realmCalendarTime(s),door=doorPoint(b,.48);
 const animals=livestockAnimals(s).filter(n=>distance(p,n)<=1.7&&
  (processing?n.owner===owner&&n.inside===b.id&&n.shelter===b.id:!p.inside&&!n.inside&&distance(door,n)<3.75)&&
  (n.owner===owner||n.sale?.market===b.id&&n.sale?.until>now));
 if(!animals.length)return '';
 const row=n=>{
  const label=n.nickname??LIVESTOCK[n.animal]?.name??'Livestock';
  const cmd=(text,op,qty)=>button(text,{act:'livestockAction',op,id:n.id,...(qty?{qty,...(n.sale?.id?{quote:n.sale.id}:{})}:{}),...(processing?{good:'confirmed',ask:'yes'}:{})});
  let content='';
  if(processing&&n.stage!=='juvenile')content=cmd('Process at this table','processLivestock');
  else if(!processing&&n.owner===owner)content=n.sale?.market===b.id?cmd('Withdraw offer','unlistLivestock'):cmd('Offer for sale','listLivestock');
  else if(!processing&&n.sale?.market===b.id)content=cmd('Buy for '+n.sale.price+' Gold','buyLivestock',n.sale.price);
  return content?'<div class="row"><span>'+esc(label)+(n.sale?.civic?' (Settlement livestock)':'')+'</span>'+content+'</div>':'';
 };
 const contents=animals.slice(0,8).map(row).join('');
 return contents?'<section><h3>'+esc(processing?'Farmstead work table':'Livestock at this market')+'</h3>'+contents+'</section>':'';
}
async function useTarget(a,ride=false){
 if(a.sel==='boat')return open('boat',a.id);
 if(!canSeeGameTarget({...me(),...interpolated.get(me().id)},a))return thoughtNote('Move where you can see that target.');
 if(a.sel==='door'){
  if(pCrook(me())&&livestockShelter(s,a.id)){
   const assigned=await action({action:'husbandry',op:'handleShelter',id:a.id},true);
   if(assigned)return;
  }
  const b=s.buildings[a.id],p=me(),spouse=s.people[p.spouse];
  const homeKey=canOpenFactionDoor(s,p,b)||sharedHeroHome(s,p,b)||s.dynasty===1&&p.home===b?.id&&spouse?.hp>0&&spouse.home===b.id&&familyOptions(s,p,spouse)?.married;
  if(b?.door?.locked&&b.door.hp>0&&!homeKey&&!canEnterCivicWorkshop(s,p,b))return open('lockedDoor',b.id);
  return action({action:'door',id:a.id});
 }
 if(a.sel==='building'){
  if(pCrook(me())&&livestockShelter(s,a.id)){
   const assigned=await action({action:'husbandry',op:'handleShelter',id:a.id},true);
   if(assigned)return;
  }
  if(s.buildings[a.id]?.estateUnclaimed||s.buildings[a.id]?.estateLoose||['tavern','well','school'].includes(s.buildings[a.id]?.type))return open('building',a.id);
  if(a.generated&&(!s.buildings[a.id]||s.buildings[a.id].type==='flag')){if((warControls()?.rts?.capturable??warControls()?.status?.capturable)===a.id||Object.values(s.director?.towns??{}).some(t=>t.flag===a.id&&t.kind==='warcamp'))return open('building',a.id);await talkTo(a.id,true);return;}
  return open('building',a.id);
 }
 if(a.sel==='livestock'){
  const n=livestockAnimal(s,a.id),market=n?.sale&&s.buildings[n.sale.market],p=me();
  if(market?.type==='market'&&!p.inside&&!n.inside&&distance(p,n)<=1.65&&n.sale.until>realmCalendarTime(s)){
   return open('building',market.id);
  }
  return action({action:'husbandry',op:'handle',id:a.id,ride});
 }
 if(a.sel==='bodyCart'&&pCrook(me())){
  const ok=await action({action:'husbandry',op:'handleCart',id:a.id},true);
  if(ok)return;
 }
 if(a.sel==='furniture'&&a.item==='furn_feedTrough'&&(heldAnimalItem(me())?.item||me().earthHands==='bucket'))
  return action({action:'husbandry',op:'handleTrough',id:a.id});

 if(a.sel==='project')return open('construction',a.id);
 if(a.sel==='furniture'){
  const p=me();
  if(p.inside&&['table','campaignMap'].includes(a.kind)){
   const w=warControls();
   if(w?.camp?.nearTable&&w.camp.command?.id===p.inside){
    if(w.rts?.fieldCampStaff)return open('fieldCampStaff',w.rts.fieldCampStaff.id);
    if(!w.rts)return openWarPlan();
   }
  }
  if(p.inside&&a.kind==='crib'){
   const farm=farmStatusView()?.sites?.find(q=>q.id===p.inside&&q.atNest&&q.nest>0);
   if(farm)return action({action:'husbandry',op:'handleNest',id:farm.id});
  }
  return open('furniture',a);
 }
 if(a.sel==='bed')return me().carryingPlayerRole?action({action:'rescueBed'}):open('bed');
 if(a.sel==='corpse'){
  if(!canReachCorpse(s,me(),s.drops[a.id]))return thoughtNote('Stand within reach of the remains on the same floor.');
  if(await action({action:'corpseInspect',id:a.id}))return open('corpse',a.id);
  return;
 }
 if(a.sel==='enemy')return hint('Press Space to attack, or use your touch/controller attack control.');
 if(a.sel==='site'){if(await action({action:'visit',id:a.id}))open('site',a);}
 if(a.sel==='drop'){
  if(s.drops[a.id]?.iceBlock){if(await action({action:'carryIceBlock',id:a.id}))selected=null;return;}
  if(s.drops[a.id]?.carryPack){
   return action({action:'carryPack',mode:'inspect',id:a.id},false,res=>{if(res?.ok&&res.pack)open('physicalPack',res.pack);});
  }
  const job=realmTownWorkTarget(s,me());
  if(!canTakeDrop(s,me(),s.drops[a.id])&&!(job?.kind==='pickup'&&job.id===a.id))return thoughtNote('These belongings are not yours.');if(await action({action:'pickup',id:a.id}))selected=null;}
 if(a.sel==='person')await talkTo(a.id);
 if(a.sel==='rescue')return open('rescue',Number(a.role));
 if(a.sel==='partner'){
  const q=s.players[a.role],p=me();
  if(!q||q.hp<=0||q.ghost||q.offline||distance(p,q)>1.85||(p.inside??null)!==(q.inside??null)||!matchingHouseFloor(p,q)){
   hint('Stand beside the other player to interact.');return;
  }
  if(s.warPlanning===1)await action({action:'warContact',target:Number(a.role)},true);
  open('social',a.role);return;
 }
 if(a.sel==='bodyCart')open('bodyCart',a.id);
 if(a.sel==='ballista')open('ballista',a.id);
 if(a.sel==='node')open('node',a);
}
async function talkTo(id,banner=false){
 if(!banner&&id&&warControls()?.access?.policy?.captain===id){if(talkSession)endTalk();return open('fieldCampPolicy',id);}
 const rts=rtsView();
 if(!banner&&rts?.advisor&&id===rts.advisor){
  const p=spatialSheetActor(),n=rtsActor(id);
  if(!n||distance(p,n)>2.5||(p.inside??null)!==(n.inside??null)||!matchingHouseFloor(p,n))return hint("Move next to your War advisor.");
  if(talkSession)endTalk();return open("warAdvisor",id);
 }
 const watch=warControls()?.watch,n=s.people?.[id]??Object.values(s.players??{}).find(q=>q.id===id);
 if(!banner&&hostileSettlementCivic(s,me(),n))return hint('They will not offer services while their settlement is hostile.');
 if(!banner&&[watch?.advisor,watch?.policyGuard].includes(id)&&id){
  const p=spatialSheetActor(),advisor=id===watch.advisor;
  if(!n||distance(p,n)>(advisor?8:2.2)||(p.inside??null)!==(n.inside??null)||!matchingHouseFloor(p,n))return hint(advisor?'Move within speaking distance of your War advisor.':'Speak to the guard beside the command tent entrance.');
  if(advisor&&p.inside&&p.inside===warControls()?.camp?.command?.id){if(distance(p,n)>1.8)return hint('Step closer to the War advisor.');return openWarPlan(null,id);}
  return open(advisor?'warAdvisor':'warPolicy',id);
 }
 if(!banner&&n?.job&&s.buildings[n.job]?.type==='posthouse'&&n.hp>0){
  const p=spatialSheetActor(),office=!n.advisor&&!n.royalAdvisor&&s.buildings[n.flag]?.advisor!==n.id&&warPostData()?.offices?.find(o=>o.id===n.job&&o.staff);
  if(office&&distance(p,n)<=2.2&&(p.inside??null)===(n.inside??null)&&matchingHouseFloor(p,n)&&!n.postalDuty&&!n.bed){
   if(talkSession)endTalk();return open('posthouse',office.id);
  }
 }
 const prior=dialogContext;
 if(talkSession!==id)endTalk();
 const ok=await action({action:'dialogue',id,banner,choice:'greet'});
 if(!ok)return;
 if(!banner){talkSession=id;talkPingAfter=performance.now()+12000;}
 if(!open(banner?'parley':'resident',id)){if(talkSession===id)endTalk();return;}
 if(prior?.which==='building')dialogContext.back=prior.context;
 body();
}
function rescueLabel(care){
 return care?.state==='downed'?'Downed':care?.state==='resting'?'Recovering in bed':care?.state==='carried'?'Being carried':'Stabilized';
}
function rescueClockText(remaining){
 const sec=Math.max(0,Math.ceil(Number(remaining)||0));
 return Math.floor(sec/60)+':'+String(sec%60).padStart(2,'0');
}
function rescueStatus(p){
 if(p.rescue?.state==='downed')return 'Downed · '+rescueClockText(p.rescue.remaining)+' to be healed';
 if(p.rescue?.state==='resting')return 'Recovering in bed · '+Math.floor(p.rescue.health??0)+' / '+Math.ceil(p.rescue.maxHealth??realmOption(s,'heroHealth'))+' health · Keep Food and Water above 25';
 if(p.rescue?.state==='carried')return 'Being carried · Wait for a friendly to reach a bed';
 if(p.rescue)return 'Stabilized · A friendly can give you Food and Water and carry you to a bed';
 if(p.carryingPlayerRole)return 'Carrying '+(s.players[p.carryingPlayerRole]?.name??'a player')+' · E at a bed to lay them down · Attack to set them down';
 return '';
}
function bandageTreatment(p,n){
 if(!realmCanBandageOther(s,p,n))return '';
 const downed=n.rescue?.state==='downed',items=realmBandageChoices(p,downed);
 if(!items.length)return '';
 const chosen=items.includes(dialogContext?.bandageItem)?dialogContext.bandageItem:items[0];
 const options=items.map(k=>{
  const def=BANDAGES[k],hp=bandageHealing(p,k,realmOption(s,'healingPower'));
  const cue=downed?def.stabilize?'Back up after 3 s':'Back up immediately':
   hp+' HP'+(bandagesInstant(p)?' now':' over '+def.seconds+' s');
  return '<option value="'+k+'"'+(chosen===k?' selected':'')+'>'+esc(def.name+' × '+p.pack[k]+' · '+cue)+'</option>';
 }).join('');
 return '<div class="bandage-treatment" role="group" aria-label="Bandage treatment"><select data-bandage-picker aria-label="Choose bandage">'+options+'</select>'+
  button('Heal',{act:'bandageHeal',...(n.role?{targetrole:n.role}:{targetperson:n.id})})+'</div>';
}
function rescuePane(target){
 const actor=me(),q=s.players[target];
 if(!q?.rescue)return '<p>This player no longer needs rescue.</p>';
 const options=realmRescueOptions(s,actor,q)??{};
 const care=q.rescue,actions=[];
 if(care.state==='downed'&&(options.heal??options.stabilize??true))
  actions.push(button('Cast Heal to stabilize',{act:'rescueHeal',target}));
 if(options.feedFood)actions.push(button('Give '+display(options.feedItem),{act:'rescueGive',target,item:options.feedItem}));
 if(options.feedWater)actions.push(button('Give 1 Water',{act:'rescueGive',target,item:'water'}));
 if(options.carry)actions.push(button('Carry player',{act:'rescueCarry',target}));
 if(options.drop)actions.push(button('Set down',{act:'rescueDrop'}));
 if(options.bed)actions.push(button('Lay in bed',{act:'rescueBed'}));
 return '<p><strong>'+esc(q.name??'Player')+'</strong> · '+esc(rescueLabel(care))+
  (care.state==='downed'?' · <span data-rescue-timer>'+rescueClockText(care.remaining)+'</span> left':'')+'</p>'+
  (care.state!=='downed'?'<p class="dim">Food '+Math.floor(care.food??q.food??0)+' · Water '+Math.floor(care.water??q.water??0)+'</p>':'')+
  (actions.length?'<div class="replyChoices">'+actions.join(' ')+'</div>':'')+
  bandageTreatment(actor,q)+'<p class="dim">'+(care.state==='downed'?'A friendly Heal spell stops the timer but leaves them down. A cloth bandage or wrapping gets them back up.':
   care.state==='resting'?'They recover while Food and Water are both above 25. Recovery ends at full health.':
   'Give them Food and Water, then carry them to an accessible bed and press E.')+'</p>';
}
function refreshWorldStatus(p){
 const time=realmCalendarTime(s),date=realmCalendarDate(s,time);
 const clockLabel=(hour,minute)=>String(hour).padStart(2,'0')+':'+String(minute).padStart(2,'0');
 const timeLabel=clockLabel(date.hour,date.minute),phase=$('phase');
 if(s.worldCalendar?.version===1){
  phase.textContent=date.weekday.slice(0,3).toUpperCase()+' · '+date.monthName.slice(0,3).toUpperCase()+' '+date.monthDay+' · '+timeLabel;
  phase.dataset.tipNative='Year '+date.year+' · Week '+date.week+' · Day '+date.yearDay+' of 365 · '+(date.dst?'Realm summer time (daylight saving)':'Realm standard time')+' · '+
   (date.isDay?'Daylight':'Night')+' · Sunrise '+clockLabel(Math.floor(date.sunrise/60),date.sunrise%60)+' · Sunset '+clockLabel(Math.floor(date.sunset/60),date.sunset%60);
 }else{
  phase.textContent=(isNight(s)?'NIGHT ':'DAY ')+(Math.floor(time/DAY)+1)+' · '+timeLabel;
  delete phase.dataset.tipNative;
 }
 const climate=realmClimate(s);
 $('climate').textContent=climate.season+' '+climate.day+'/'+climate.length+' · '+climate.weather+' · '+climate.temperature+'°C';
 const front=climate.front,climateElement=$('climate'),biome=REALM_BIOMES[realmBiomeAt(s,Math.floor(p.x),Math.floor(p.y))];
 if(biome)climateElement.textContent+=' · '+biome.name;
 climateElement.dataset.tipNative='Year '+climate.year+' · '+climate.season+' · Day '+climate.day+' of '+climate.length+
  (front&&front.kind!=='clear'?' · '+front.name+' front'+(front.severity==='severe'?' · severe':''):'');
 climateElement.classList.toggle('weather-warning',front?.severity==='severe');
 const [cx,cy]=chunkAt(p.x,p.y),site=sitesFor(s,cx,cy,s.settlementGen),q=s.director?.towns?.[site?.id]??site;
 const [hexQ,hexR]=streamingHex(p.x,p.y);
 $('region').textContent=(q?q.name.toUpperCase()+(q.stage?' · '+q.stage.toUpperCase():''):null)??(territoryAt(s,p.x,p.y)?'CLAIMED FRONTIER':'WILDERNESS')+' · HEX '+hexQ+' / '+hexR;
}
function hud(force=false){
 elementalUI.sync();spellMediaUI?.sync();
 updateInviteHud();
 inspectLiving(performance.now());
 refreshRequisitionPanel();
 if(mode)syncSneakControl();
 const p=me();
 trackTutorialPractice(performance.now(),p);
 const spirit=realmIsSoul(p),channel=realmActionChannel(p);
 refreshHandStatus(p,spirit);
 syncHandInventory(p);
 if(guardInputs.has('touch-block')&&(spirit||channel&&channel!=='elemental'||p.ghost||p.rest||p.rescue||p.hp<=0||p.stamina<=0))clearTouchBlock();
 presentSelfCountdown(p);
 if(spirit){
  if(placing&&placing.type!=='soulVessel'){placing=null;rotatingPlacement=null;placementPreview=null;}
  touchInspect=false;selected=null;
  if(corporealPanels.has(dialogContext?.which)&&$('dialog').open)$('dialog').close();
 }
 if(p.soulFallen&&livingId(p.soulFallen.id)&&p.soulFallen!==markedSoulFall){markedSoulFall=p.soulFallen;roster.bury(p.soulFallen.id,p.soulFallen.life);}
 const heirsAvailable=spirit&&!!p.soulSuccession&&!p.soulTether&&realmHeirs(s,p).length>0;
 familyMenu.hidden=spirit&&!heirsAvailable;
 familyMenu.textContent=heirsAvailable?'Continue as an heir':'Family tree';
 for(const id of corporealControls)$(id).hidden=spirit||id==='warField'&&isRtsRules();
 $('meters').hidden=spirit;
 $('friendsMenu').hidden=spirit||(mode==='solo'?!(p.npcFactionMembership||p.nomadJourney):mode!=='live'||!s.socialView);
 if(mode==='solo')$('friendsMenu').textContent='Groups';
 $('soulCancel').hidden=!p.soulTether&&!p.soulPossession&&!channel;
 $('soulCancel').textContent=channel==='homunculus'?(realmCalendarTime(s)>=p.soulChannel.until?'Finish homunculus':'Cancel channel'):channel==='bandage'?'Cancel bandaging':channel==='possession'?'Cancel possession':channel==='livestock'?'Cancel animal handling':'Return to body';
 chatInput.readOnly=spirit||!!channel;
 if((spirit||channel)&&talkActive)closeTalkOverlay();
 touchControls.refreshActions();
 carryMenu.hidden=!p.carryIce&&!corpseOnActor(s,p);
 carryMenu.textContent=p.carryIce?'Set ice in hex ahead':'Put down body';
 if(!hudDock.mobileActive()||!hudDock.minimized('world'))refreshWorldStatus(p);
 $('heroTitle').textContent=p.name??'Wayfarer';
 const years=s.dynasty&&!spirit?ageText(realmAge(s,p)):'';
 $('heroLevel').textContent=spirit?'Spirit':'Lv. '+(1+Math.floor((p.xp??0)/50))+(years?' · '+years:'');
 const room=visualRoom(),plan=room&&houseSpec(s,room),pose=interpolated.get(p.id)??p;
 $('interior').hidden=spirit||!room;
 $('interior').textContent=plan?.stories>1?'Use room · Floor '+(houseLevel(pose)+1)+' / '+plan.stories:'Use room';
 const meters=p.rescue?.state==='resting'?{...p,hp:p.rescue.health??0}:p;
 const vitalCaps=realmVitalCaps(s,p),thinking=thoughtBubbles&&mode&&!document.hidden&&gameplayControlsFree()&&thoughtOwner(p);
 if(thinking)privateThoughts.observe(thinking,p.id,p,vitalCaps,performance.now());
 html($('meters'),metersHTML(meters,p.rescue?.maxHealth??realmOption(s,'heroHealth'),realmOption(s,'heroNeeds'),{...vitalCaps,...(p.rescue?.maxHealth?{hp:p.rescue.maxHealth}:{})}));
 skillHud.update();
 $('undoFlag').hidden=!isPolygonZone(placing)||!placing.points.length;
 $('cancelAction').hidden=!placing&&!p.rest&&!touchInspect;
 $('cancelAction').textContent=p.rest?'Wake':'Cancel';
 const orient=canRotatePlacement(placing);
 $('rotatePlacement').hidden=!orient;
 $('reversePlacement').hidden=!orient;
 const axes=furnitureAxisEnabled(placing);
 $('furniturePlacementTools').hidden=!axes;
 if(axes){
  $('furnitureAuto').setAttribute('aria-pressed',String(!Number.isFinite(placing.z)));
  $('furnitureConfirm').disabled=!!placing.pending;
 }

 cancelDeveloperMove.hidden=placing?.type!=='devPlayerMove';
 cancelDeveloperMove.disabled=!!placing?.pending;
 const turnHelp=' · Hold R / Shift+R to rotate';
 const taskHint=placing?.type==='dmPoint'?'Choose campaign location · Click or tap ground · Esc cancels':placing?.type==='devPlayerMove'?'Move '+placing.name+' · Choose clear ground · Esc cancels':placing?.type==='teardown'?teardownLabels[placing.kind]+' · '+(placing.previewReason||'Choose a '+(placing.kind==='building'?'building':'road tile'))+' · Esc cancels':
  placing?.type==='furniture'?display(placing.item)+' · '+(placing.previewReason||'Aim or tap to position, then Place')+
   (furnitureAxisEnabled(placing)&&Number.isFinite(placing.lastCandidate?.info.fixture?.z)?' · Z '+placing.lastCandidate.info.fixture.z.toFixed(3):'')+turnHelp+' · Esc cancels':
  isPolygonZone(placing)?polygonZoneName(placing)+' · '+placing.points.length+'/12 flags · L-click add / R-click undo / E finish / Esc cancel':
  placing?.type==='workedRoad'?'Work road hex · Click or tap a nearby surface with a shovel · Esc finishes':
  placing?(['road','wall'].includes(placing.type)?(placing.start?'Choose the '+placing.type+' endpoint':'Choose the '+placing.type+' start'):'Choose a site on the map')+
   (placing.previewReason?' · '+placing.previewReason:Object.hasOwn(BUILD,placing.type)?' · Orange is the footprint':' · Green is buildable')+(cam.scale<19&&(terrainHeightsOn||!Object.hasOwn(BUILD,placing.type))&&placing.type!=='wall'?' · Zoom in for heights':'')+(orient?turnHelp:'')+' · Esc cancels':null;
 const aidStatus=soulStatus(p)||rescueStatus(p)||(p.carryIce?'Carrying ice · Attack to set it ahead':null);
 const work=selected?.sel==='teardown'?targetNow():null;
 if(selected?.sel==='teardown'&&!work)selected=null;
 $('focus').textContent=aidStatus||(taskHint??(work?work.label+' · '+teardownJobText(work.job):selected?selected.label+' · '+nice(distance(p,targetNow()??p))+' tiles':p.hp<=0?(canStartFreshAfterBleedout(s,p)?'Fallen · start a new character':p.runEnded?'Game over · no surviving heir':'Game over · choose an heir'):''));

 $('attack').disabled=mode==null||!!p.rescue||!p.bodyCarry&&!p.carryingPlayerRole&&!p.carryIce&&(s.combatRules!==2&&(!['enemy','door'].includes(selected?.sel)&&!nearbyDoor()));
 $('block').disabled=!mode||s.combatRules!==2||p.hp<=0;
 $('interact').disabled=!mode||p.hp<=0;
 const nearbyPenGate=nearLivestockGate(p);
 const useLabel=spirit?'Interact with vessel':p.carryingPlayerRole?'Use bed or nearby target':isPolygonZone(placing)?'Finish zone':nearbyPenGate?(nearbyPenGate.open?'Close livestock gate':'Open livestock gate'):work?'Work teardown':selected?'Use target':'Interact';
 if($('interact').textContent!==useLabel)$('interact').textContent=useLabel;
 commands();
 if(force&&dialogContext)body();
}
const cargoLabel=(used,max)=>formatMass(used)+' / '+formatMass(max)+(s.cargoMassVersion===1?' wt':' items');
const cargoMeter=(used,max)=>'<p class="dim"><strong>'+cargoLabel(used,max)+'</strong>'+(used>max?' · Over capacity. Remove items to make room.':'')+(s.cargoMassVersion===1?' · Coins use the purse.':' · Gold uses no item space.')+'</p>';
const carryPackLabel=k=>({sack:'Sack',bag:'Bag',backpack:'Backpack',pockets:'Pockets'})[k]??'Pack';
const carryPackSlot=k=>({hand:'hand',body:'body',back:'back'})[k]??'pockets';
const carryPackAct=(label,mode,props={})=>button(label,{act:'carryPack',mode,...props});
function packStationLink({id,inside=null,station}){
 if(s.carryPacksVersion!==1)return '';
 return '<p>'+button('Open pack crafting',{act:'openPackCraft',id,station,...(inside?{inside}:{})})+'</p>';
}
function markPacksViewed(){
 const h=$('body');
 if(dialogContext?.which==='crafting'&&hudDock.sheetVisible()&&h.querySelector('#recipeCategory')?.value==='packs')firstDay.mark('pack-recipes');
}
function openCrafting(category){
 const pane=dialogContext?.which==='crafting'&&hudDock.sheetVisible()?dialogContext:worldSheetState('crafting',null);
 pane.craftCategory=category;
 pane.craftSearch='';
 pane.craftOnly=false;
 pane.craftStation='all';pane.craftPage=0;
 delete pane.craftRecipe;
 if(pane===dialogContext)body();else if(!open('crafting',null,false,pane))return;
 const categoryPicker=$('recipeCategory');
 categoryPicker?.focus({preventScroll:true});
 categoryPicker?.scrollIntoView({block:'nearest'});
 markPacksViewed();
}
function packCraftEntries(p,station=null,supplies=realmCraftInventory(s,p)){
 if(s.carryPacksVersion!==1)return [];
 const fixture=station?.station==='fixture'?station.id:null,
  building=fixture?station.inside:station?.station==='building'?station.id:null;
 const atStation=(fixture||building)&&
  (fixture?!furnitureUseOptions(s,p,s.buildings[building],fixture)?.reason:canUseFactionService(s,p,s.buildings[building]));
 const where=atStation?{...(fixture?{fixture}:{}),...(building?{id:building}:{})}:{};
 const make=(item,name,label,mode,cost,props,info=[])=>{
  const missing=(s.freePlay===true?[]:Object.entries(cost)).filter(([k,n])=>(supplies[k]??0)<n).map(([k,n])=>n-(supplies[k]??0)+' '+display(k));
  return {id:item,name,object:'item:'+item,icon:'pack',station:'By hand',ingredients:s.freePlay===true?{}:cost,free:s.freePlay===true,available:!missing.length,
   info,
   desc:missing.length?'Missing '+missing.join(', ')+'.':(item==='cloth'?'Use woven cloth to sew a carry pack.':'Select the crafted pack in Inventory to equip it.'),
   actions:[missing.length?'<button type="button" disabled>'+esc(label)+'</button>':carryPackAct(label,mode,{...props,...where})]};
 };
 return [make('cloth','Woven cloth','Weave cloth','weaveCloth',{fiber:3},{}),
  ...Object.entries(CARRY_PACKS).map(([kind,m])=>make(kind,m.name,'Craft '+m.name.toLowerCase(),'craft',m.cost,{kind},[
   ['Weight limit',m.capacity+(s.cargoMassVersion===1?' wt':' items')],['Equip',m.slots.length===1?'Hand only':'Hand or '+m.slots[0]]
  ]))];
}
function carryPackCommands(q){
 const props={id:q.id};
 return [q.equipped?carryPackAct('Stow','stow',props):'',
  ...(q.slots??[]).filter(k=>k!==q.equipped).map(k=>carryPackAct('Equip on '+carryPackSlot(k),'equip',{...props,slot:k})),carryPackAct('Put down','drop',props)];
}
function packSlotsPanel(p){
 const v=realmPackView(s,p);if(!v)return '';
 const rows=v.packs??[],hands=Object.entries(v.handLoad??{}).filter(([,qty])=>qty>0);
 return '<section aria-label="Carry equipment"><h3>Carry equipment</h3>'+
  '<p class="dim">Gathered items go to '+esc(v.active?carryPackLabel(rows.find(q=>q.id===v.active)?.kind):'Pockets')+'.</p>'+
  (hands.length?'<p>In your hands: '+esc(hands.map(([k,n])=>display(k)+' x '+n).join(', '))+'</p><div class="rpg-actions">'+carryPackAct('Put down hand load','dropHand')+' '+carryPackAct('Store hand load','storeHand')+'</div>':'')+
  (!rows.some(q=>q.equipped)?'<p class="dim">No pack equipped.</p>':'')+
  (!rows.length?button('How to make a pack',{act:'packRecipeGuide'}):'')+'</section>';
}
function physicalPackPanel(p,q){
 if(!q)return '<p>This pack is no longer available.</p>';
 const v=realmPackView(s,p),otherIds=['pockets',...(v?.packs??[]).filter(z=>z.id!=='pockets').map(z=>z.id)].filter(id=>id!==q.id);
 const current=otherIds.includes(dialogContext.otherPack)?dialogContext.otherPack:(otherIds.includes(v?.active)?v.active:otherIds[0]);
 const other=current&&realmPackView(s,p,current);
 const section=(name,container,act)=>{
  const entries=(container?.contents??[]).map(({item,qty})=>({id:'stack:'+item,object:'item:'+item,name:display(item),n:qty,
   icon:item==='gold'?'coin':'pack',label:name,info:[['Quantity',qty]],
   actions:[rpgQuantity('carryPack',item,qty,act==='take'?'Take':'Store',{mode:act,id:q.id,other:current})]}));
  const k='physicalPack-'+act;
  return '<h3>'+esc(name)+'</h3>'+(container?.grid?renderInventoryGrid(container.grid,entries,k,{transfer:{side:act,peer:current}}):
   renderRpgDossier(entries,null,{section:k,empty:'Nothing here.',name,floating:true}));
 };
 return cargoMeter(q.used,q.capacity)+
  (q.ground?'<p>'+carryPackAct('Pick up pack','pickup',{id:q.id})+
   (s.cargoMassVersion===1?(q.slots??[]).map(slot=>' '+carryPackAct('Equip on '+carryPackSlot(slot),'equip',{id:q.id,slot})).join(''):'')+'</p>':'')+
  (otherIds.length?'<label>Transfer to or from <select id="physicalPackTransfer">'+otherIds.map(id=>{
   const row=v?.packs?.find(z=>z.id===id),name=id==='pockets'?'Pockets':carryPackLabel(row?.kind)+' · '+(row?.equipped??'stowed')+' · '+cargoLabel(row?.used,row?.capacity);
   return '<option value="'+esc(id)+'"'+(id===current?' selected':'')+'>'+esc(name)+'</option>';
  }).join('')+'</select></label><p class="dim">Drag a stack to the other grid to transfer it, or use the item menu for a quantity.</p><div class="bucket-exchange"><div class="bucket-column">'+section(other?.name??'Your inventory',other,'store')+'</div><div class="bucket-column">'+section('In this pack',q,'take')+'</div></div>':
   '<p class="dim">Carry another pack to transfer between containers.</p>')+
  (!q.ground&&q.id!=='pockets'?'<p>'+carryPackAct('Put down','drop',{id:q.id})+'</p>':'');
}
function bodySlotsPanel(p){
 if(!s.realmHandsVersion)return '';
 const h=visibleMediaHands(p);
 const name=v=>v?(v==='haul'?'Loose haul':v==='load'?'Carrying load':v==='dirtBucket'?'Dirt bucket':v==='bucket'?'Water bucket':esc(display(v))):'Free';
 const active=p.weapon,mounts=realmWeaponMountOptions(active),slots=realmPackView(s,p)?.packs??[];
 const packAt=k=>slots.find(q=>q.equipped===k)?.kind;
 const activeTorch=p.portableLight?.kind,lightItem=activeTorch&&PORTABLE_LIGHTS[activeTorch]?.item;
 const mounted=(slot,label,kind)=>'<div class="row"><span><strong>'+label+'</strong><small>'+name(kind??null)+
  (kind?' · Equipped':' · Empty')+'</small></span><span class="rpg-actions">'+
  (kind?button(slot==='back'?'Take off back':'Take off hip',{act:'backWeapon',mode:'remove',slot,item:kind})+' '+
   button(realmTwoHanded(kind)?'Draw to both hands':'Draw to main hand',{act:'backWeapon',mode:'draw',slot,item:kind}):
   mounts.includes(slot)?button('Stow on '+slot,{act:'backWeapon',mode:'stow',slot,item:active}):'')+'</span></div>';
 const tools=['hatchet','pick','shovel'].filter(k=>gearEquippedItem(p,k));
 return '<details class="rpg-fieldcraft" data-body-kit'+((dialogContext?.bodyKitOpen??Boolean(p.backWeapon||p.hipWeapon))?' open':'')+'><summary>On your body</summary>'+
  (h.both?'<p><strong>Both hands:</strong> '+esc(h.main)+'</p>':'<p><strong>Left hand:</strong> '+esc(h.off??'Empty')+' · <strong>Right hand:</strong> '+esc(h.main??'Empty')+'</p>')+
  '<p><strong>Armor:</strong> '+name(p.armor)+' · <strong>Body bag:</strong> '+(packAt('body')?carryPackLabel(packAt('body')):'Free')+
  ' · <strong>Backpack:</strong> '+(packAt('back')?carryPackLabel(packAt('back')):'Free')+
  ' · <strong>Belt light:</strong> '+(p.portableLight?.mode==='belt'?name(lightItem):'Free')+'</p>'+
  (tools.length?'<p><strong>Tools:</strong> '+tools.map(k=>name(k)+(p.earthHands===k?' (held)':' (stowed)')).join(' · ')+'</p>':'')+
  mounted('back','Weapon sling (back)',p.backWeapon)+mounted('hip','Weapon loop (hip)',p.hipWeapon)+
  '<p class="dim">Drag gear between compatible equipment slots and your inventories. Items only move if the destination has room. Two-handed weapons need both hands free. With two weapons equipped, attacks use the right-hand weapon. You can still gather into your inventory with occupied hands, but carrying an overflow load needs both. Long weapons fit on your back, not your hip.</p></details>';
}
function boatCraftPanel(p,supplies){return (p.boatCarry?'<p>'+button('Set boat down',{act:'boatAct',op:'setDown'})+'</p>':'')+'<details class="rpg-fieldcraft"><summary>Boat assembly</summary><p>Make hull sections, benches and oars at a Joinery or Workshop Table. Assemble on land with both hands empty. Face or point at nearby water and press E to launch.</p>'+Object.entries(BOATS).map(([kind,d])=>'<div class="row"><span><strong>'+esc(d.name)+'</strong><small>'+d.seats+' seats · '+Object.entries(d.cost).map(([k,n])=>esc(display(k)+' '+(supplies[k]??0)+'/'+n)).join(' · ')+'</small></span>'+button('Assemble and lift',{act:'boatAct',op:'assemble',kind})+'</div>').join('')+'</details>'; }
function boatPanel(p,id){const b=s.boats?.[id],d=boatSpec(b);if(!d)return '<p>The boat is no longer here.</p>';const aboard=p.boatId===b.id;const people=Object.values(s.players).filter(q=>q.boatId===id);return '<p><strong>'+esc(d.name)+'</strong> · '+d.seats+' seats</p>'+(aboard?'<p>W/S row and A/D turn from any seat when nobody else is rowing. Stand on deck to walk, crouch, shoot or use skills. Walk off the side or disembark to swim.</p>'+Array.from({length:d.seats},(_,i)=>{const q=people.find(q=>q.boatSeat===i);return '<div class="row"><span>'+esc('Seat '+(i+1))+(q?' · '+esc(q.name??'Occupied'):'')+'</span>'+(!q?button('Take a seat',{act:'boatAct',op:'seat',id,seat:i}):q===p?button('Stand up',{act:'boatAct',op:'stand',id}):'')+'</div>';}).join('')+button('Disembark',{act:'boatAct',op:'leave',id}):button('Board boat',{act:'boatAct',op:'board',id})+((b.ownerRole===p.role||b.unclaimed)&&!people.length?' '+button('Lift boat',{act:'boatAct',op:'carry',id}):''));}
function characterCrafting(p){
 const supplies=realmCraftInventory(s,p);
 return '<section class="character-crafting" aria-label="Crafting recipes">'+boatCraftPanel(p,supplies)+nearbyCraftSummary(p)+
  renderRpgCraft(p,{...inventoryState(p,supplies),husbandry:s.husbandry,craftRoom:p.inside&&s.buildings[p.inside]&&!houseLevel(p)&&canUseFactionService(s,p,s.buildings[p.inside])?s.buildings[p.inside]:null},packCraftEntries(p,currentCharacterStation(),supplies))+'</section>';
}
function nearbyCraftSummary(p){
 const nearby=realmCraftInventory(s,p,{groundOnly:true}),items=Object.entries(nearby).filter(([,n])=>n>0);
 return items.length?'<p class="dim"><strong>In crafting reach:</strong> '+items.slice(0,8).map(([k,n])=>esc(n+' '+display(k))).join(' · ')+(items.length>8?' · and more':'')+'</p>':'';
}
const carryingTotals=p=>({used:playerCargo(p,s),capacity:packCarryCapacity(s,p)});
function carryingBreakdown(p){
 if(!s.cargoCapacityVersion&&!s.carryPacksVersion)return '';
 const {used,capacity}=carryingTotals(p),rows=realmCargoBreakdown(s,p),part=k=>k.startsWith('part:')?display(k.slice(5)):display(k);
 return '<section class="carry-breakdown" aria-label="Carrying weight"><p><b>Carrying '+esc(cargoLabel(used,capacity))+'</b>'+
  (used>capacity?' <strong class="carry-over">· Over capacity</strong>':'')+'</p>'+
  '<p class="dim">Equipment slots show what you’re wearing. This total is the stored load, including loose gear, components, runes, stowed packs, and carried market stall goods. Coins and your hand load are separate.</p>'+
  (rows.length?'<details data-carry-breakdown'+(dialogContext?.weightBreakdownOpen??(used>capacity)?' open':'')+
   '><summary>What’s taking up space?</summary><ul>'+rows.map(({kind,item,n,weight})=>
    '<li><span>'+esc(part(item))+' × '+n+' <small>'+esc(kind)+'</small></span><b>'+esc(formatMass(weight))+(s.cargoMassVersion===1?' wt':' items')+'</b></li>').join('')+'</ul></details>':'<p class="dim">No storage weight.</p>')+
  '</section>';
}
function inventoryExtraItems(p){
 const owned=realmPackView(s,p),rows=[];
 for(const q of (owned?.packs??[]).filter(row=>!row.equipped)){
  const label=carryPackLabel(q.kind);
  rows.push({id:'pack:'+q.id,object:'item:'+q.kind,name:label,n:1,tab:'equipment',group:'packs',icon:'pack',label:'Carry equipment',marked:!!q.equipped,
   info:[['Load',cargoLabel(q.used,q.capacity)]],actions:carryPackCommands(q)});
 }
 for(const [i,id] of (isRtsRules()?[]:p.warPlanPapers??[]).entries())rows.push({id:'paper:'+id,object:'item:battlePlan',name:'Sealed battle plan',n:1,tab:'supplies',group:'scrolls',icon:'scroll',
  label:'Dispatch '+(i+1),actions:[button('Read',{act:'warOpenPlan',id}),button('Drop',{act:'warPlanDrop',id})]});
 for(const note of warPostData()?.notes??[])rows.push({id:note.id,object:'item:note',name:'Note',n:1,tab:'supplies',group:'scrolls',icon:'scroll',
  label:'From '+note.from,actions:[button('Use note',{act:'warPostUseNote',id:note.id}),button('Set aside',{act:'warPostDiscard',id:note.id})]});
 const lesson=magicLessonData()?.own?.active;
 if(lesson)rows.push({id:'paper:'+lesson.id,object:'item:lessonScroll',name:lesson.name+' lesson scroll',n:1,tab:'supplies',group:'scrolls',icon:'scroll',
  label:'Lesson from '+lesson.teacherName,info:[['Study time',lesson.duration+' seconds standing still'],['Progress',lesson.stageLabel]],actions:[lesson.stage==='scroll'?button('Study lesson',{act:'magicLessonAction',op:'study',id:lesson.id}):'',button('Set aside',{act:'magicLessonAction',op:'discard',id:lesson.id})]});
 return rows;
}
function inventoryState(p,craftInventory=null){return {...dialogContext,realmTime:s.time,stationCraftingVersion:s.stationCraftingVersion,handsVersion:s.realmHandsVersion,freePlay:s.freePlay===true,
 ...(craftInventory?{craftInventory,arrowCost:realmCost(s,{wood:1,fiber:1},'gearCost'),boltCost:realmCost(s,{ore:1,wood:1},'gearCost'),ammoYield:realmOption(s,'ammoYield'),options:s.options}:{}),bandageHealingPower:realmOption(s,'healingPower')};}
function personalInventorySections(p){
 const owned=realmPackView(s,p);
 if(!owned)return null;
 const order={body:0,back:1,hand:2};
 const packs=[...(owned.packs??[])].sort((a,b)=>(order[a.equipped]??3)-(order[b.equipped]??3)||a.id.localeCompare(b.id));
 const labels=new Map(),seen=new Map(),loose=inventoryExtraItems(p);
 const label=row=>{
  if(row.id==='pockets')return 'Pockets';
  const name=carryPackLabel(row.kind)+(row.equipped?' ('+carryPackSlot(row.equipped)+')':' (stowed)');
  const n=(seen.get(name)??0)+1;
  seen.set(name,n);
  return n===1?name:name+' '+n;
 };
 const sections=['pockets',...packs.map(row=>row.id)].flatMap(id=>{
  const row=realmPackView(s,p,id),grid=row?.grid??realmInventoryGrid(s,p,id);
  if(!grid||!row)return [];
  const active=id===(owned.active??'pockets'),name=label(row);
  labels.set(id,name);
  // Actions that read the active inventory (e.g. Eat, Drop, Use)
  // must not consume the identically named stack in another container.
  const keys=new Set([...grid.entries,...grid.overflow].map(item=>item.key));
  const gearItems=Object.fromEntries(Object.entries(p.gearItems??{}).filter(([id])=>keys.has('gear:'+id)));
  const stored=id==='pockets'?p.carryPacks?.pockets:p.carryPacks?.items?.[id];
  const actor=active?{...p,gearItems}:{...p,pack:Object.fromEntries((row.contents??[]).map(({item,qty})=>[item,qty])),
   gearItems,gearParts:{},gearRunes:{},gearEquipped:{},weapon:null,auxWeapon:null,armor:null,offhand:null,earthHands:null,quality:stored?.quality??{}};
  const detail=id==='pockets'?'On your person':row.equipped?'Equipped on '+carryPackSlot(row.equipped):'Stowed';
  return [{id,grid,name,detail,active,actor,mass:cargoLabel(row.used,row.capacity),
   extraEntries:loose.filter(item=>keys.has(item.id))}];
 });
 return sections.map(row=>({...row,peers:sections.filter(q=>q.id!==row.id).map(q=>({id:q.id, name:labels.get(q.id)}))}));
}
function packInventoryContents(p){
 const held=corpseOnActor(s,p);
 return '<p>'+button('Search the area',{act:'areaSearchOpen'})+'</p>'+(spellMediaUI?.inventoryMarkup()??'')+(p.carryIce?'<p>Carrying one ice block. '+button('Set ice in hex ahead',{act:'dropIceBlock'})+'</p>':'')+
  (held?'<p>Carrying '+esc(corpseName(p,held))+'. '+button('Put down body',{act:'dropCorpse'})+'</p>':'')+warPaperInventory(p)+inventory(p);
}
function inventory(p){
 const containers=personalInventorySections(p),stock=containers?.length?{containers}:{grid:realmInventoryGrid(s,p),extraEntries:inventoryExtraItems(p)};
 return (s.stationCraftingVersion===1&&p.fabricationOrder&&!(s.buildings[p.fabricationOrder.forge]?.hp>0)?
  '<p>The forge that held your commission is gone. '+button('Recover commission',{act:'industry',mode:'recoverCommission'})+'</p>':'')+
  (realmCarriedSalveCount(s,p)>0?'<p>'+button('Apply healing salve ('+realmCarriedSalveCount(s,p)+')',{act:'classApplySalve'})+'</p>':'')+(realmCarriedPotionCount(s,p)>0?'<p>'+button('Drink healing potion ('+realmCarriedPotionCount(s,p)+')',{act:'classDrinkPotion'})+'</p>':'')+(realmHeldVolatileOrb(p)?'<p>'+button('Throw held alchemist bomb',{act:'classThrowOrb'})+'</p>':'')+(realmHasLiveOrb(s,p)?'<p>'+button('Drop attached live alchemist bomb',{act:'classDropLiveOrb'})+'</p>':'')+(realmHasPinJam(s,p)?'<p>'+button('Remove attached clothespin',{act:'classRemovePin'})+'</p>':'')+carryingBreakdown(p)+renderRpgPack(p,{...inventoryState(p),...stock,objectIcons:dialogContext?.which==='corpse'});
}
function inventoryDoll(p,loot=false){
 const hands=visibleMediaHands(p),use=realmHandUse(p),grips=realmHandPresentation(p),packs=realmPackPose(s,p)??{},light=p.portableLight?.mode==='belt'?PORTABLE_LIGHTS[p.portableLight.kind]?.item:null;
 const item=k=>k?display(k):null,slot=(key,label,item,icon,kind,actions=[],handDrag=null,handDrop=null)=>({key,label,item,icon,kind,actions,handDrag,handDrop});
 const mountedDrag=(source,kind)=>kind?{source,item:kind,gear:p.gearEquipped?.[source+'Weapon']??null}:null;
 const activeDrag=(side,k)=>k&&(k===p.weapon||k===p.auxWeapon)&&realmWeaponMountOptions(k).length?
  {source:'active',fromHand:side,item:k,gear:p.gearEquipped?.[side==='off'&&p.auxWeapon?'auxWeapon':'weapon']??null}:null;
 const visual=grip=>!grip?null:grip.item==='bucket'?'water':grip.item==='dirtBucket'?grip.wet?'wetDirt':'dirt':grip.item;
 const owned=realmPackView(s,p)?.packs??[];
 const gearPack=where=>{const q=owned.find(row=>row.equipped===where);return q?carryPackCommands(q):[];};
 const canInspect=Object.keys(p.gearEquipped??{}).length>0&&!!learnedInspectAbility(p,'cls-reliquary-appraiser-01',['A'],'spell');
 const inspectGear=where=>p.gearEquipped?.[where]&&canInspect?[rpgButton('Inspect instantly','classInspect',{gear:p.gearEquipped[where]})]:[];
 const unequip=where=>[...inspectGear(where),rpgButton('Unequip','gearUnequip',{slot:where})];
 const mounted=(where,k)=>k?[...inspectGear(where+'Weapon'),button(where==='back'?'Take off back':'Take off hip',{act:'backWeapon',mode:'remove',slot:where,item:k}),
  button(realmTwoHanded(k)?'Draw to both hands':'Draw to right hand',{act:'backWeapon',mode:'draw',slot:where,item:k})]:[];
 const lightActions=k=>portableLightMenu(p,k,s.time)?.actions??[];
 const handDrop=(side,k)=>k&&(grips[side]?.slot==='haul'||heldAnimalItem(p,side,k)||k==='haul'||activeDrag(side,k)||side==='main'&&packs.hand||p.earthHands===k||k==='woodShield'||p.portableLight?.mode==='hand'&&PORTABLE_LIGHTS[p.portableLight.kind]?.item===k)?
  {slot:side==='main'?'right':'left',item:grips[side]?.slot==='haul'?grips[side].item:k,...(activeDrag(side,k)?.gear?{gear:activeDrag(side,k).gear}:{})}:null;
 const handBaseActions=(side,k)=>heldAnimalItem(p,side,k)?
  [rpgButton('Put into inventory','stowAnimalItem',{slot:side==='main'?'right':'left'})]:
  k==='haul'?[carryPackAct('Store hand load','storeHand')]:
  activeDrag(side,k)?[...(k==='book'?[p.gearEquipped?.[side==='off'&&p.auxWeapon?'auxWeapon':'weapon']?
    elementalBookAction(p.gearEquipped[side==='off'&&p.auxWeapon?'auxWeapon':'weapon']):elementalLegacyBookAction()]:[]),
    ...unequip(side==='off'&&p.auxWeapon?'auxWeapon':'weapon')]:
  side==='main'&&packs.hand?gearPack('hand'):
  k&&p.earthHands===k?[rpgButton('Stow tool','earthHands',{mode:'stow'})]:
  k==='woodShield'?unequip('offhand'):lightActions(k);
 const handActions=(side,k)=>{
  const drop=handDrop(side,k),base=handBaseActions(side,k);
  return drop?[...base,rpgButton('Drop from hands','dropWornHand',drop)]:base;
 };
 const slots=[
  slot('armor','Armor',item(p.armor),'armor',p.armor,p.armor?unequip('armor'):[]),
  slot('left','Left hand',hands.off,'kit',visual(grips.off)??(hands.off?.includes(' drawn card')?'spellCard':null),handActions('off',use.off),activeDrag('off',use.off),handDrop('off',use.off)),
  slot('bodyPack','Body bag',item(packs.body),'pack',packs.body,gearPack('body')),slot('belt','Belt light',item(light),'rune',light,lightActions(light)),
  slot('back','Back sling',item(p.backWeapon),'kit',p.backWeapon,mounted('back',p.backWeapon),mountedDrag('back',p.backWeapon)),
  slot('right','Right hand',hands.main,'kit',visual(grips.main)??(hands.main?.includes(' drawn card')?'spellCard':null),handActions('main',use.main),activeDrag('main',use.main),handDrop('main',use.main)),
  slot('hip','Hip loop',item(p.hipWeapon),'kit',p.hipWeapon,mounted('hip',p.hipWeapon),mountedDrag('hip',p.hipWeapon)),
  slot('backpack','Backpack',item(packs.back),'pack',packs.back,gearPack('back'))
 ];
 const parked=p.carriedSlots??{};
 for(const q of slots){
  const ob=parked[q.key]??(['left','right'].includes(q.key)?Object.values(parked).find(o=>o.grip==='both'):null);
  if(!ob)continue;
  const held={slot:q.key,item:ob.item,...(ob.gear?{gear:ob.gear}:{}),...(ob.pack?{pack:ob.pack}:{})};
  Object.assign(q,{kind:ob.item,item:(ob.qty>1?ob.qty+' ':'')+display(ob.item),handDrag:null,handDrop:held,
   actions:[rpgButton('Put in pockets','stowCarriedSlot',held),rpgButton('Set down','dropWornHand',held)]});
 }
 return renderPaperDoll(p.name,slots,loot?'':bodySlotsPanel(p)+packSlotsPanel(p),{objectIcons:loot});
}

function corpseName(p,d){return d?.corpse?.captain&&!p?.inspectedCorpses?.[d.id]?'Unexamined remains':d?.corpse?.name??'Remains';}
const corpsePaperSlots=[
 ['armor','Armor','armor'],['left','Left hand','kit'],['bodyPack','Body bag','pack'],['belt','Belt light','rune'],
 ['back','Back sling','kit'],['right','Right hand','kit'],['hip','Hip loop','kit'],['backpack','Backpack','pack']
];
function corpseInventoryPanel(p,d){
 const c=d.corpse, equipment=c.equipment??{};
 const equipped=new Set(Object.values(equipment).map(row=>row?.gear).filter(Boolean));
 const items=[], bag={},visual={};
 const gearInfo=row=>row?[['Condition',Math.round(100*(row.durability??0)/Math.max(1,row.maxDurability??1))+'%'],...(row.parts??[]).filter(o=>o.broken).map(o=>['Broken component',display(o.kind)])]:[];
 const put=(key,item,n,label,info=[])=>{
  if(!(n>0)||!item)return;
  bag[key]=n;visual[key]=key.startsWith('gear:')?'gear:'+item:item;
  items.push({id:key.includes(':')?key:'stack:'+key,n,name:display(item),object:'item:'+item,icon:'pack',label,info,
   actions:[rpgButton(n===1?'Take':'Take stack','lootDrag',{id:d.id,item:key,qty:n})]});
 };
 for(const [item,n] of Object.entries(d.pack??{}))put(item,item,n,'Belongings');
 for(const [id,row] of Object.entries(d.gearItems??c.gearItems??{}))if(!equipped.has(id)&&!d.corpseStorage?.['gear:'+id])put('gear:'+id,row.kind,1,'Assembled equipment', gearInfo(row));
 for(const [id,row] of Object.entries(d.gearParts??c.gearParts??{}))put('part:'+id,row.kind,1,'Component');
 for(const [id,n] of Object.entries(d.gearRunes??c.gearRunes??{}))put('rune:'+id,id,n,'Rune');
 for(const [id,row] of Object.entries(d.carryPackItems??c.carryPackItems??{}))if(!d.corpseStorage?.['pack:'+id]&&!Object.values(equipment).some(e=>e.pack===id))put('pack:'+id,row.kind,1,'Carry equipment');
 for(const [i,row] of (d.warPlanPapers??c.warPlanPapers??[]).entries())put('paper:'+(row?.id??row??i),'battlePlan',1,'Dispatch');
 const slots=corpsePaperSlots.map(([key,label,icon])=>{
  const row=equipment[key],item=row?.item??(row?.gear&&(d.gearItems??c.gearItems)?.[row.gear]?.kind);
  return {key,label,icon,item:item?display(item):null,kind:item,info:gearInfo(d.gearItems?.[row?.gear]),
   actions:item?[rpgButton('Take','lootDrag',{id:d.id,slot:key,qty:1})]:[]};
 });
 if(equipment.earthHands&&!equipment.right){
  const row=equipment.earthHands,key='earthHands',item=row.item;
  slots[5]={key,label:'Right hand',icon:'kit',item:display(item),kind:item,actions:[rpgButton('Take','lootDrag',{id:d.id,slot:key,qty:1})]};
 }
 const grid={...packInventoryGrid('backpack',bag,k=>k==='gold'?{w:1,h:1,stack:999}:inventoryItemFootprint(visual[k]??k)),container:'remains:'+d.id,kind:'pockets',editable:false};
 const owned=realmPackView(s,p),gold=p.pack?.gold??0;
 const containers=personalInventorySections(p),stock=containers?.length?{containers}:{grid:realmInventoryGrid(s,p),extraEntries:inventoryExtraItems(p)};
 const playerGold=gold>0?renderInventoryGrid({container:owned?.active??'pockets',kind:'pockets',width:1,height:1,entries:[{item:'gold',stackIndex:0,x:0,y:0,w:1,h:1,n:gold}],overflow:[],used:1,total:1},
  [{id:'stack:gold',name:'Gold',n:gold,object:'item:gold',icon:'coin'}],'corpseLoot-playerGold',{objectIcons:true,transfer:{side:'inline',peer:owned?.active??'pockets'}}):'';
 return '<p class="dim loot-instruction">Drag items or equipped gear between the inventories. Drop on a pack to choose where it goes.</p><div class="corpse-exchange">'+
  '<section class="corpse-owner" data-loot-owner="player" aria-label="Your equipment and inventory"><h3>You</h3>'+inventoryDoll(p,true)+renderRpgPack(p,{...inventoryState(p),...stock,objectIcons:true,lootView:true})+(playerGold?'<h4>Coin purse</h4>'+playerGold:'')+'</section>'+
  '<section class="corpse-owner" data-loot-owner="corpse" aria-label="Equipment and belongings on the body"><h3>'+esc(corpseName(p,d))+'</h3>'+
  renderPaperDoll(corpseName(p,d),slots,'',{scope:'remains',objectIcons:true})+renderInventoryGrid(grid,items,'corpseLoot-remains',{objectIcons:true,transfer:{side:'take',peer:d.id}})+'</section></div>';
}
function corpseTransferTarget(top,drag){
 const here=inventoryPane(drag.node);
 if(here?.which!=='corpse')return null;
 const receiver=top?.closest?.('[data-loot-owner]'),sender=drag.node.closest('[data-loot-owner]');
 if(!receiver||!sender||receiver.dataset.lootOwner===sender.dataset.lootOwner)return null;
 const taking=sender.dataset.lootOwner==='corpse';
 const rawSlot=drag.wornCell?.dataset.equipmentSlot;
 if(!rawSlot&&!drag.source)return null;
 const equipped=top.closest('[data-equipment-slot]');
 const grid=top.closest('[data-inventory-container]');
 const slot=rawSlot??null;
 const item=drag.source?.item;
 const playerContainer=realmPackView(s,me())?.active??'pockets';
 const source=taking?(slot?{slot}:{item,qty:drag.source.n}):slot?{slot}:{item,qty:drag.source.n,container:drag.grid?.dataset.inventoryContainer??playerContainer};
 const target=taking?{container:grid?.dataset.inventoryContainer??playerContainer,
  ...(equipped?{slot:equipped.dataset.equipmentSlot}:{})}:equipped?{slot:equipped.dataset.equipmentSlot}:{};
 const amount=Math.max(1,Math.min(999,source.qty??1));
 return {node:grid??equipped??receiver,run:e=>corpseTransferAction({id:here.context,mode:taking?'take':'store',source:{...source,qty:amount},target},e,here)};
}
async function corpseTransferAction(request,event,here=dialogContext){
 if(here?.which!=='corpse'||here.context!==request.id)return;
 let reply;
 const ok=await action({action:'corpseLoot',...request},true,res=>{reply=res;});
 if(ok)inventoryChanged(here);
 else interfaceError(reply?.message??'Could not transfer that item.',event);
}

function bucketCarried(p,preferred=null){
 const view=realmPackView(s,p);
 if(!view)return [{id:null,name:'Your pack',bag:p.pack??{},grid:realmInventoryGrid(s,p)}];
 const slots=['pockets',...(view.packs??[]).filter(x=>x.equipped&&x.id!=='pockets').map(x=>x.id)];
 return slots.map(id=>{
  const v=realmPackView(s,p,id),active=id===(view.active??'pockets');
  const bag=Object.fromEntries((v?.contents??[]).map(({item,qty})=>[item,qty]));
  if(p.pack?.gold>0)bag.gold=p.pack.gold;
  return {id,name:id==='pockets'?'Pockets':carryPackLabel(v?.kind)+' ('+carryPackSlot(v?.equipped)+')',
   bag,grid:v?.grid??realmInventoryGrid(s,p,id),preferred:id===preferred||(!preferred&&active)};
 });
}
function compactBucketGrid(bag,width=5){
 const size=Math.max(4,Math.ceil(Object.keys(bag).reduce((sum,k)=>{const p=inventoryItemFootprint(k);return sum+Math.max(1,p.w*p.h);},0)/width)+2);
 return packInventoryGrid('backpack',bag,k=>({...k==='gold'?{w:1,h:1}:inventoryItemFootprint(k),stack:Math.min(10000,bag[k]??999)}),null,{width,height:Math.min(72,size)});
}
function bucketStockPanel(p,title,stock,{accept=inventoryTransferItem,incoming=true,titles='Items',itemInfo=null,extras='',instructions=null}={}){
 const choices=bucketCarried(p,dialogContext?.bucketContainer),carried=choices.find(x=>x.preferred)??choices[0];
 const section=(side,label,bag,board,counter)=> {
  const take=side==='stock',id=(take?'external:':'personal:')+(carried.id??'pack'),rows=Object.entries(bag).filter(([k,n])=>inventoryTransferItem(k)&&n>0);
  const entries=rows.map(([k,n])=>({id:'stack:'+k,object:'item:'+k,name:display(k),n,icon:k==='gold'?'coin':'pack',
   info:[['Quantity',n],...(take&&itemInfo?itemInfo(k):[])],actions:[take||incoming&&accept(k)?rpgQuantity('bucketMove',k,n,take?'Take':'Store',{mode:take?'take':'store'}):'']}));
  const gold=!take&&bag.gold>0;
  const visible=board?{...board,container:id,editable:false}:null;
  const markup=renderInventoryGrid(visible,entries.filter(row=>!gold||row.id!=='stack:gold'),'bucketInventory-'+side,
   {transfer:{side:'bucket',peer:id},caption:label,counter});
  const purse=gold?renderInventoryGrid({container:id,editable:false,kind:'pockets',width:1,height:1,entries:[{item:'gold',stackIndex:0,x:0,y:0,w:1,h:1,n:bag.gold}],overflow:[],used:1,total:1},
   entries.filter(row=>row.id==='stack:gold'),'bucketInventory-purse',{transfer:{side:'bucket',peer:id},caption:'Coins',counter:' ' } ):'';
  return markup+purse;
 };
 const payload=Object.fromEntries(Object.entries(stock??{}).filter(([k,n])=>inventoryTransferItem(k)&&Number.isSafeInteger(n)&&n>0));
 const board=carried.grid??compactBucketGrid(carried.bag,4);
 return '<p class="dim">'+esc(instructions??('Drag stacks between the grids, or use the item menu to move a quantity.'+(incoming?'':' This storage only allows taking its available output.')))+'</p>'+
  '<div class="bucket-exchange"><section class="bucket-column" data-bucket-owner="player" data-bucket-container="'+esc(carried.id??'')+'" aria-label="Your inventory"><h3>Your inventory</h3>'+
  (choices.length>1?'<select aria-label="Choose your inventory" data-bucket-select>'+choices.map(q=>'<option value="'+esc(q.id)+'"'+(q.id===carried.id?' selected':'')+'>'+esc(q.name)+'</option>').join('')+'</select>':'')+
  section('player',carried.name,carried.bag,board,null)+'</section><section class="bucket-column" data-bucket-owner="stock" aria-label="'+esc(title)+'"><h3>'+esc(title)+'</h3>'+
  section('stock',titles,payload,compactBucketGrid(payload),Object.keys(payload).length+' item '+(Object.keys(payload).length===1?'type':'types'))+extras+'</section></div>';
}
function areaSearchPanel(p){
 const v=realmAreaSearchView(s,p),fmt=n=>n.toFixed(1);
 const rowInfo=k=>{
  const rows=v.sources[k]??[];
  return rows.slice(0,12).map(q=>[q.label,q.n+' · '+fmt(q.distance)+' units away']).concat(rows.length>12?[['Other piles',rows.length-12]]:[]);
 };
 const other=v.objects.length?'<h4>Separate belongings</h4>'+v.objects.map(o=>
  '<article class="loot-card"><strong>'+esc(o.label)+'</strong><small> · '+fmt(o.distance)+' units away</small>'+
   (o.reachable?button(o.kind==='modular'?'Pick up item':o.kind==='ice'?'Lift ice block':o.kind==='corpse'?'Inspect body':o.kind==='pile'?'Open pile':'Open pack',{act:'areaSearchObject',id:o.id,kind:o.kind}):'<p class="dim">Move closer to interact.</p>')+'</article>').join(''):'';
 const extra=(!Object.keys(v.stock).length?'<p class="dim">No accessible loose items in range.</p>':'')+other;
 return '<p data-area-search-radius="'+v.radius+'"><strong>Search radius: '+fmt(v.radius)+' units</strong> · Based on Perception</p>'+
  bucketStockPanel(p,'Nearby ground',v.stock,{titles:'Loose items',itemInfo:rowInfo,extras:extra,
   instructions:'Drag or Shift-click to pick up or set down items. Use the item menu for quantities. Loose items are picked up from the closest accessible piles; your discarded items stay at your feet. Separate belongings use their own inventory. Water in bottles or loose piles is included; natural rivers and pools must be scooped directly.'});
}
function cartCargoPanel(c,p){
 if(s.cargoCapacityVersion!==1)return '';
 return cargoMeter(cargoWeight(c.cargo,s),realmCartCapacity(s))+bucketStockPanel(p,'Handcart cargo',c.cargo,{titles:'Cargo'});
}
function realmSpellbook(p){
 const known=Object.entries(REALM_SPELLS).filter(([k])=>p.learnedSpells?.includes(k)||magicTrialSpellForUI()===k).sort((a,b)=>rpgByName(a[1],b[1]));
 const entries=known.map(([k,v])=>({id:k,icon:'rune',name:v.name,label:'Learned spell',tag:Math.round(v.mana*realmOption(s,'spellCost'))+' MP',
  marked:p.readySpell===k,markLabel:'Readied',desc:v.description,
  info:[['Mana',Math.round(v.mana*realmOption(s,'spellCost'))],...(v.kind==='channel'?[['Cast','Channel']]:v.damage>0?[['Range',v.range],['Base damage',v.damage]]:[['Range',v.range],['Effect','Soul ejection']])],
  actions:p.readySpell===k?[rpgButton('Clear readied spell','clearSpell')]:[rpgButton('Ready spell','readySpell',{spell:k},true)]}));
 return renderRpgDossier(entries,dialogContext.rpgFocus?.spellbook,{section:'spellbook',name:'Learned spells',floating:true,iconsOnly:true,
  empty:'No learned spells. Buy a scroll at a market, then choose Learn spell in your pack.'})+
  (spellMediaUI?.inventoryMarkup()??'')+renderSubclassSpellbook(p,dialogContext.subclassSpellSelection)+elementalUI.spellbookMarkup()+
  (known.length?'<p class="rpg-footnote">Equip a magical weapon. In Magic mode, Attack casts the readied spell. Clear it to return to elemental channeling. Press X to switch back to normal attacks.</p>':'');
}

function propertyTaxPanel(b){
 if(s.civicTaxVersion!==1||!s.localDialogue)return '';
 const p=me(),f=s.buildings[b.flag],due=civicTaxBalance(s,p,f),rate=civicTaxForBuilding(s,b);
 if(b.type==='bank')return '<details class="workshop-record"'+(due?' open':'')+'><summary>Settlement taxes</summary>'+
  '<p class="dim">Bank workers collect any unreserved gold left in town storehouses and bring it here.</p>'+
  '<p>Your property tax balance: <strong>'+due+' gold</strong>. Taxes accrue daily on personally claimed homes and businesses.</p>'+
  (due?(p.pack.gold?button('Pay '+Math.min(due,p.pack.gold)+' gold',{act:'payPropertyTax',id:b.id}):'<p class="dim">Carry gold to pay your outstanding balance.</p>'):'')+'</details>';
 if(rate&&(b.claimedBy??(HOUSING.includes(b.type)?b.reservedHome:null))===p.role)
  return '<p class="dim">Property tax: '+rate+' gold per day · '+due+' gold due in this settlement. Pay at the town bank.</p>';
 return '';
}
function storage(b,privateBusiness=false){return liveStockRegion(privateBusiness?'privateStorage':'storage',storageContents(b,privateBusiness));}
function storageContents(b,privateBusiness=false){
 const armory=b.type==='armory';
 const p=me(),permitted=canInteractProperty(s,p,b);
 if(!permitted)return '<p>This inventory is private. Use the business’s counter or workshop for its public services.</p>';
 const granary=b.type==='granary';
 const meter=granary?'<p class="dim"><strong>'+granaryStockUnits(b.stock).toLocaleString('en-US')+' / '+realmStoreCapacity(b,s).toLocaleString('en-US')+' food units</strong>. Food and food ingredients only.</p>':
  armory?cargoMeter(cargoWeight(b.stock,s),realmStoreCapacity(b,s))+'<p class="dim">Weapons, armor, ammunition and tools. Clerks transfer surplus from settlement stock.</p>':
  b.type==='store'&&s.cargoCapacityVersion===1?cargoMeter(cargoWeight(b.stock,s),realmStoreCapacity(b,s)):'';
 return meter+'<span data-quick-stock-container hidden></span>'+bucketStockPanel(p,display(b.type),b.stock,{
  accept:k=>(!granary||isFoodItem(k))&&(!armory||armoryStockItem(k))&&(b.type!=='bank'||k==='gold'),
  incoming:privateBusiness||b.type!=='smith',titles:'Stock'});
}

function localForge(b){
 const old=(b.queue??[]).filter(o=>!o.modular),legacy=Object.entries(b.stock??{}).some(([key,n])=>n>0&&GEAR[key]);
 const smith=s.armory===1?Object.values(s.people).find(n=>n.job===b.id&&canOpenRequisition(s,me(),n)):null;
 const commissions=smith?'<p>'+button('Commission arms',{act:'openRequisition',id:smith.id})+'</p>':'';
 return commissions+renderRealmForge(s,me(),b,{...dialogContext,craftInventory:realmCraftInventory(s,me())})+
  ((old.length||legacy||!b.generated&&s.armory!==1)?'<details class="workshop-record"><summary>Settlement and older forge orders</summary>'+
   (old.length?'<p class="dim">'+old.length+' other order(s) in progress.</p>':'')+
   (legacy?storage(b):'')+
   (!b.generated&&s.armory!==1?'<p class="dim">Order standard supplies for workers and recruits from town stock.</p><div class="loot-grid">'+Object.entries(GEAR).filter(([k,g])=>k!=='shepherdCrook'&&!g.spellMedia).map(([k,v])=>'<article class="loot-card"><strong>'+esc(v.name)+'</strong><small>'+esc(showQty(realmCost(s,v.cost,'gearCost')))+'</small>'+button('Order for town',{act:'forge',id:b.id,item:k,source:'town'})+'</article>').join('')+'</div>':'')+'</details>':'');
}
function localCounter(t){
 return renderRealmShop(s,me(),t,dialogContext,realmTradePrice);
}
const caravanPhases={awaitingCart:'Waiting for a handcart',royalRequest:'Seeking the ruler’s approval',
 loading:'Loading the handcart',escort:'Arranging an escort',hitching:'Gathering at the handcart',outbound:'Traveling to the destination',
 returning:'Bringing the handcart home',cancelling:'Cancel requested'};
function market(b){
 const o=s.markets[b.id];
 if(o&&!['done','cancelled'].includes(o.phase)){
  const status=o.approval?'<p>'+esc(caravanPhases[o.phase]??display(o.phase))+'</p>'+
   (o.tradeStatus?'<p class="dim">'+esc(o.tradeStatus)+'</p>':'')+
   (o.escortStatus?'<p>'+esc(o.escortStatus)+'</p>':'')+'<p>Handcart: '+(o.cartId?'Assigned':'Not assigned')+'<br>Cart cargo: '+esc(showQty(o.cargo)==='None'?'Nothing loaded yet':showQty(o.cargo))+'</p>':
   '<p>'+esc(display(o.phase))+'</p><p>Staged at market: '+esc(showQty(o.staged))+'<br>Cart cargo: '+esc(showQty(o.cargo)==='None'?'Nothing loaded yet':showQty(o.cargo))+'</p>';
  return '<h3>Trade in progress</h3>'+status+
    (o.abort?'':button('Cancel current trade',{act:'cancel',id:b.id}))+animalCounter(b);
 }
 const st={},gold=buildingsOf(s,'bank',b.flag).reduce((n,a)=>n+(a.stock.gold??0),0);
 for(const a of buildingsOf(s,'store',b.flag))for(const [k,v] of list(a.stock))st[k]=(st[k]??0)+v;
 if(dialogContext.orderDraft?.market!==b.id)dialogContext.orderDraft={market:b.id,buy:{},sell:{}};
 dialogContext.orderPrice=realmCaravanQuote(s,b);
 return (o?'<p>Last order: '+esc(display(o.phase))+(o.exchange?' · Sold '+esc(showQty(o.exchange.sold))+' · Bought '+esc(showQty(o.exchange.bought)):'')+'</p>':'')+
  (s.traderCaravans===1?'<p class="dim">Assign a Trader and leave an empty, unhitched handcart within 22 tiles of the market. To make one, use Build a settlement → Craft furniture &amp; town props → Handcart. The Trader loads it and asks the advisor for an escort.</p>':'')+
  renderCaravanOrder(b,st,gold,dialogContext.orderDraft,dialogContext.orderPrice)+animalCounter(b);
}
function civicForgeStock(b){
 const modular=Object.values(b.civicGear??{}).filter(g=>g?.id&&GEAR[g.kind]&&!GEAR[g.kind].spellMedia);
 const plain=list(b.stock).filter(([k])=>GEAR[k]&&!GEAR[k].spellMedia&&k!=='ballista');
 if(!modular.length&&!plain.length)return '';
 const money=me().pack.gold??0;
 const row=(kind,id,rarity,detail)=>{
  const price=s.marketEconomy===1?civicSmithPrice(s,b,kind,rarity):realmTradePrice(s,kind,'buy')+3*rarity;
  return '<div class="row"><span>'+esc(GEAR[kind].name)+'<small>'+esc(grade(rarity+1)+' · '+detail)+'</small></span>'+
   button('Buy · '+price+'g',{act:'civicSmithBuy',id:b.id,gear:id,quote:price})+'</div>';
 };
 return '<h3>Smith’s ready stock</h3><p class="dim">Your purse: '+money+'g</p>'+
  modular.map(g=>row(g.kind,g.id,g.rarity??0,nice(g.durability)+' / '+nice(g.maxDurability)+' durability')).join('')+
  plain.map(([kind,n])=>row(kind,kind,Math.max(0,Math.min(4,(b.qualities?.[kind]??1)-1)),n+' available')).join('');
}
function civicMarketStock(n,p){
 if(n.civicStall?.phase!=='open')return '';
 const written=realmWizardVendorView(s,p,n);
 const goods=list(n.civicStall.stock).map(([k])=>[k,civicStallQuantity(s,n,k)]).filter(([k,qty])=>qty>0&&k!=='gold'&&COMMODITIES.includes(k));
 return '<h3>'+(n.civicStall.counter?'Market counter':'Market stall')+'</h3><p class="dim">Your purse: '+(p.pack.gold??0)+'g</p>'+
  (goods.map(([k,qty])=>{const price=s.marketEconomy===1?civicRetailPrice(s,k,n.flag):realmTradePrice(s,k,'buy');return '<div class="row"><span>'+esc(display(k))+'<small>'+qty+' available</small></span>'+
   button('Buy one · '+price+'g',{act:'civicStallBuy',id:n.id,item:k,quote:price})+'</div>';}).join('')||(!written.length?'<p>The merchant has no goods left.</p>':''))+
  (written.length?'<h4>Written spells from settlement inventory</h4>'+written.map(g=>{
   const details=g.spells?g.spells.map(x=>x.name+' · '+x.duration+'s').join(' / '):
    'Tier '+g.tier+' · '+g.duration+'s · '+(g.elements??[]).join(' + ')+(g.offensive?' · Offensive':' · Utility or defense');
   return '<div class="row"><span><strong>'+esc(g.name)+'</strong><small>'+esc(details)+'</small></span>'+
    button('Buy · '+g.price+'g',{act:'wizardScrollBuy',id:n.id,store:g.store,gear:g.id,quote:g.price})+'</div>';
  }).join(''):'');
}
function canHostReleaseClaim(b){
 return mode==='live'&&party.host===true&&realmHostClaimAt(s,me(),b);
}
function hostClaimControl(b){
 return canHostReleaseClaim(b)?button('Release claim',{act:'hostReleaseClaim',id:b.id}):'';
}
function propertyStaffing(b){
 const p=me(),claim=propertyClaimStatus(s,p,b);
 if(!claim){
  const offer=realmBusinessPurchase(s,p,b,true);if(!offer)return '';
  return '<section aria-label="Buy business"><h3>Business for sale</h3>'+
   (offer.reason?'<p>'+esc(offer.reason)+'</p>':'<p><strong>'+offer.price+' gold</strong> ('+offer.premises+' premises and '+offer.stock+' stock). Existing staff stay on.</p>'+
    (offer.canBuy?button('Buy business for '+offer.price+' gold',{act:'buyNpcBusiness',id:b.id,quote:offer.price}):
    '<small>'+(!offer.near?'Stand by the entrance or inside.':!offer.afford?'Carry enough gold in your pack.':'Finish fighting to buy this business.')+'</small>'))+'</section>';
 }
 const owner=claim.proprietor;
 const name=owner===p.role?'you':s.players[owner]?.name??socialPeers[owner]?.name??'another player';
 const readout=owner!=null?'<p class="dim">Claimed by '+esc(name)+'.</p>':'';
 if(claim.canClaim)return readout+button(claim.kind==='home'?'Claim this home':'Claim this business',{act:'propertyClaim',id:b.id});
 const release=claim.canRelease&&!canHostReleaseClaim(b)?button(claim.kind==='home'?'Release my home':'Release business claim',{act:'propertyClaim',id:b.id,release:'yes'}):'';
 if(claim.kind==='home'||!claim.manage)return readout+release+(claim.reason&&owner==null?'<p class="dim">'+esc(claim.reason)+'</p>':'');
 return readout+release;
}
function businessManagementPanel(b){
 const v=realmBusinessManagementView(s,me(),b);
 if(!v)return b.businessHiring?'<p><strong>Now hiring</strong> · Speak to the proprietor about work.</p>':'';
 const tabs={staffing:'Staffing',finances:'Finances',operations:'Operations'},active=dialogContext.businessTab??'staffing';
 const q=v.finance,clock=h=>String(h).padStart(2,'0')+':00';
 const strip=Object.entries(tabs).map(([key,label])=>'<button type="button" data-act="businessTab" data-kind="'+key+'" aria-pressed="'+(active===key)+'"'+(active===key?' class="primary"':'')+'>'+label+'</button>').join(' ');
 let content='';
 if(active==='staffing'){
  content='<h3>Staffing</h3><p><strong>'+v.staff+' / '+v.limit+' positions filled</strong> · '+v.vacancies+' vacant</p>'+
   (v.hiring?'<p>The Now Hiring sign is posted at the entrance.</p>':'')+
   (v.hiring||v.vacancies?button(v.hiring?'Take down Now Hiring sign':'Put up Now Hiring sign',{act:'businessManage',mode:'hiring',id:b.id,enabled:v.hiring?'no':'yes'}):'')+
   (v.workers.length?v.workers.map(n=>'<div class="row"><span>'+esc(n.name)+'<small>'+clock(n.shift.work)+'–'+clock(n.shift.relax)+'</small></span>'+
    button('Dismiss '+n.name,{act:'propertyStaff',mode:'fire',id:b.id,person:n.id})+'</div>').join(''):'<p>No resident workers.</p>')+
   (v.playerWorkers?'<p>'+v.playerWorkers+' player '+(v.playerWorkers===1?'employee':'employees')+'.</p>':'')+
   '<p class="dim">Speak to an unemployed adult resident in this settlement to offer them a vacancy.</p>';
 }else if(active==='finances'){
  content='<h3>Finances</h3><dl class="audience-report">'+
   (q.till==null?'<div><dt>Cash</dt><dd>This till is managed by the faction.</dd></div>':
    '<div><dt>In the till</dt><dd>'+q.till+' gold</dd></div><div><dt>Available cash</dt><dd>'+q.movable+' gold</dd></div><div><dt>Sales levy reserved</dt><dd>'+q.salesLevy+' gold</dd></div>')+
   '<div><dt>Current resident staff wages due</dt><dd>'+q.unpaidWages+' gold</dd></div>'+
   '<div><dt>Property tax</dt><dd>'+q.taxDaily+' gold/day; '+q.townDue+' gold due across this settlement</dd></div></dl>'+
   '<p class="dim">Residents collect their wages at a bank. Pay your property taxes there.</p>'+
   (q.till==null?'':'<div class="row"><label>Gold to move <input type="number" min="1" max="999" step="1" inputmode="numeric" data-business-field="quantity" aria-label="Gold to move" value="'+esc(dialogContext.businessDraft?.quantity??1)+'"></label>'+
   button('Deposit gold',{act:'businessManage',mode:'fund',id:b.id})+button('Withdraw gold',{act:'businessManage',mode:'draw',id:b.id})+'</div>');
 }else{
  const field=(name,label)=>'<label class="rule-field"><span>'+label+'</span><input type="number" min="0" max="23" step="1" inputmode="numeric" data-business-field="'+name+
   '" value="'+esc(dialogContext.businessDraft?.[name]??v.hours[name])+'" aria-label="'+label+'"></label>';
  content='<h3>Operations</h3><p>'+v.orders+' queued orders'+(v.shipment?' · Shipment: '+esc(display(v.shipment)):'')+'</p>'+
   '<p class="dim">Set when work, relaxation and sleep start. These are the business defaults; individual NPC schedules and urgent duties take priority.</p>'+
   field('work','Shift starts')+field('relax','Shift ends')+field('sleep','Rest begins')+
   '<div class="replyChoices">'+button('Save business hours',{act:'businessManage',mode:'schedule',id:b.id})+
   (v.usingDefault?'':button('Restore default hours',{act:'businessManage',mode:'resetSchedule',id:b.id}))+'</div>';
 }
 return '<section aria-label="Business management"><h3>Business management</h3><div class="replyChoices">'+strip+'</div>'+content+'</section>';
}
$('body').addEventListener('input',e=>{
 const key=e.target.dataset.businessField;
 if(key&&dialogContext?.which==='building')(dialogContext.businessDraft??={})[key]=e.target.value;
});
$('body').addEventListener('keydown',e=>{
 if(e.key==='Enter'&&e.target.dataset.businessField){e.preventDefault();e.stopPropagation();e.target.blur();}
});
function furnishingPanel(b){
 const hero=me();
 if(hero.inside!==b.id)return '';
 const list=listFurniture(s,b,houseLevel(hero));
 return '<details data-furniture-panel'+(dialogContext.furnitureOpen?' open':'')+'><summary>Furniture · '+list.length+'</summary><p class="dim">Use a nearby furnishing, or pack it up if you own it. To place a new item, craft it and choose Place from Inventory.</p>'+
  (list.length?list.map(f=>'<div class="row"><span>'+esc(display(f.item))+'</span>'+
   (distance(hero,f)<=2.3?button('Use',{act:'furnitureOpen',id:f.id,building:b.id}):'<small>Move closer</small>')+'</div>').join(''):'<p>No furniture on this floor.</p>')+'</details>';
}
function fixtureBucketContents(p,f,storage){
 const goods=Object.fromEntries((storage.contents??[]).map(({item,qty})=>[item,qty]));
 return '<p class="dim">'+esc(storage.used)+' / '+esc(storage.capacity)+' stored</p>'+
  bucketStockPanel(p,display(f.item),goods,{accept:k=>storage.accepts?.includes(k)===true,titles:'Contents'});
}
function pileBucketContents(p,pile){
 return pile&&canTakeDrop(s,p,pile)?bucketStockPanel(p,'Ground pile',pile.pack,{titles:'Contents'}):'<p class="dim">This pile is no longer accessible.</p>';
}
function furnitureUsePanel(context){
 const p=me(),b=context?.inside?s.buildings[context.inside]:null,id=context?.id;
 const result=furnitureUseOptions(s,p,b,id),f=result?.fixture;
 if(!f)return '<p class="dim">'+esc(result?.reason??'This furnishing is no longer here.')+'</p>';
 if(f.kind==='noticeBoard')return result.reason?'<p>'+esc(result.reason)+'</p>':adventureNoticeBoard(p,b);
 const link={id,building:b?.id??''},act=(label,mode,extra={})=>button(label,{act:mode==='inspectCampaignMap'?'warInspectMap':'furnitureUse',...link,mode,...extra});
 const use=(result.actions??[]).map(a=>a.disabled?'<button type="button" disabled>'+esc(a.label)+'</button>':
  act(a.label,a.mode,{...(a.item?{item:a.item}:{}),...(a.qty?{qty:a.qty}:{})})).join(' ');
 let out='<p><strong>'+esc(display(f.item))+'</strong></p>'+
  (result.description?'<p>'+esc(result.description)+'</p>':'')+
  (result.reason?'<p class="dim">'+esc(result.reason)+'</p>':'')+
  (use?'<div class="rpg-actions">'+use+'</div>':'');
 if(!result.reason&&['desk','table','cot','bench','counter'].includes(f.kind)){
  out+='<div class="row"><span>Cards on this furnishing</span>'+act('Place blank card','placeSpellCard')+'</div>';
  for(const d of Object.values(s.drops??{}))if(d.surfaceFixture===id&&(d.inside??null)===(b?.id??null)&&canTakeDrop(s,p,d)){
   const m=d.modularDropView??realmModularDropView(s,p,d);
   if(m?.kind==='spellCard'||d.pack?.blankSpellCard>0)out+='<div class="row"><span>'+esc(m?.name??'Blank card')+'</span>'+button('Inscribe card here',{act:'spellMediaOpen',kind:'card',drop:d.id})+button('Take card',{act:'pickup',id:d.id})+'</div>';
  }
 }
 if(!result.reason){
  const work=Object.values(p.quests??{}).filter(q=>q.state==='active'&&q.kind==='service'&&q.service?.building===b?.id&&q.service.fixture===id&&q.service.readyAt==null);
  out+=work.map(q=>'<div class="row"><span>'+esc(q.name)+'<small>Resident service</small></span>'+
   button('Prepare service here',{act:'npcQuest',id:q.id,choice:'prepare'})+'</div>').join('');
 }
 const storage=result.storage;
 if(storage){
  out+=liveStockRegion('fixture',fixtureBucketContents(p,f,storage));
 }
 if(result.recipes?.length){
  const available=realmCraftInventory(s,p),free=s.freePlay===true,query=String(dialogContext.workshopSearch??'').slice(0,90),only=!!dialogContext.workshopOnly;
  const terms=query.toLocaleLowerCase().trim().split(/\s+/).filter(Boolean);
  const rows=result.recipes.map(q=>{
   const name=q.name??display(q.item),materials=free?[]:Object.entries(q.inputs??{}).filter(([,n])=>n>0),
    ready=!q.disabled,short=materials.some(([k,n])=>(available[k]??0)<n),key=[name,...Object.keys(q.inputs??{}).map(display)].join(' ').toLocaleLowerCase();
   return {q,name,materials,ready,short,key,shown:(!only||ready)&&terms.every(v=>key.includes(v))};
  }).sort((a,b)=>Number(b.ready)-Number(a.ready)||a.name.localeCompare(b.name));
  out+='<details class="craft-fixture-list" open><summary>Workshop recipes ('+rows.length+')</summary><section class="craft-workshop-filter" data-craft-workshop>'+
   '<div class="recipe-filters"><label>Search this workshop<input type="search" data-workshop-search maxlength="90" value="'+esc(query)+'" placeholder="Product or ingredient"></label><label class="craftable-filter"><input type="checkbox" data-workshop-only'+(only?' checked':'')+'> Ready here only</label></div>'+
   '<p class="dim" data-workshop-count>'+rows.filter(row=>row.shown).length+' / '+rows.length+' recipes</p><div class="craft-workbench-grid">'+rows.map(({q,name,materials,ready,short,key,shown})=>
    '<article class="craft-workbench-card"'+(shown?'':' hidden')+' data-workshop-recipe="'+esc(key)+'" data-workshop-ready-now="'+String(ready)+'"><header><strong>'+esc(name)+'</strong><span class="recipe-status" data-state="'+(ready?'ready':'missing')+'">'+(ready?'Ready':short?'Materials missing':'Busy / unavailable')+'</span></header>'+
    '<div class="craft-workbench-meta"><b>Makes ×'+esc(q.count??1)+(q.byproducts?' + '+esc(Object.entries(q.byproducts).map(([k,n])=>n+' '+display(k)).join(', ')):'')+'</b>'+(Number.isFinite(q.seconds)?'<small>'+esc(q.seconds)+' s</small>':'')+'</div>'+
    (free?'<p class="dim">No ingredients (Free Play)</p>':'<ul class="recipe-requirements">'+materials.map(([k,n])=>'<li '+((available[k]??0)<n?'data-material-short':'')+'><span>'+esc(n+' '+display(k))+'</span><small>'+esc((available[k]??0)+' in reach'+((available[k]??0)<n?' · '+(n-(available[k]??0))+' missing':' ✓'))+'</small></li>').join('')+'</ul>')+
    '<div class="recipe-actionbar">'+(ready?act(q.item==='plank'?'Saw boards':'Make','start',{item:q.item}):'<button type="button" disabled>Make</button>')+'</div></article>'
   ).join('')+'</div></section></details>';
 }
 if(result.batch){
  const ready=typeof result.batch.ready==='number'?result.batch.ready<=s.time:!!result.batch.ready;
  out+='<p class="dim" data-fixture-pending="'+String(!ready)+'">'+esc(ready?'Ready to collect: '+(result.batch.outputs?Object.entries(result.batch.outputs).map(([k,n])=>n+' '+display(k)).join(' + '):display(result.batch.item)):display(result.batch.item)+' is being prepared.')+'</p>'+
   (ready&&!(result.actions??[]).some(a=>a.mode==='claim')?act('Collect output','claim'):'');
 }
 if(typeof result.text==='string'){
  out+='<p class="fixture-note">'+esc(result.text||'No notes yet.')+'</p>';
  if(result.canWrite)out+='<form id="fixtureWrite"><label>Note <textarea name="note" maxlength="240" rows="3">'+esc(result.text)+'</textarea></label><button type="submit">Save note</button></form>';
 }
 if(result.forge)out+='<p>'+button(dialogContext.fixtureForge?'Back to furnishing':'Open forge',{act:'furnitureForge'})+'</p>';
 if(result.forge&&dialogContext.fixtureForge)return out+renderRealmForge(s,p,{id,generated:true},{...dialogContext,craftInventory:realmCraftInventory(s,p)});
 if(!result.reason&&['bench','vat'].includes(f.kind))out+=renderRealmWorkshopParts(s,p,{id,kind:f.kind,fixture:true,building:b?.id},{button,available:realmCraftInventory(s,p)});
 if(!result.reason&&['bench','table','loom'].includes(f.kind))out+=packStationLink({id,inside:b?.id,station:'fixture'});
 if(canPackFurniture(s,p,b,id))out+='<p>'+button('Pack up',{act:'furniturePack',...link})+'</p>';
 return out;
}

function talkToWarTrapper(n){
 const w=warControls();
 if(!w?.canCommand||!w.hasWarParty||talkSession!==n.id||n.unit?.kind!=='trapper'||
    !(n.unit.trapperOwner===role||s.socialView?.warMembers?.[n.unit.trapperOwner]?.rank==='captain'))return '';
 const pick=(label,order,size)=>w.watch?warTalkButton(label,n.name+': '+label):button(label,{act:'warTrapperOrder',id:n.id,order,...(size?{size}:{})});
 const camp=!w.camp?'<p class="dim">Survey dry ground with room for four gates. Medium takes three Trappers; large takes six.</p>'+
  ['small','medium','large'].map(size=>pick('Set up '+size+' siege camp','setup',size)).join(' '):'';
 return '<div class="replyChoices">'+camp+' '+pick('Call Trappers to follow','follow')+' '+pick('Dismiss Trapper escort','dismiss')+'</div>';
}
function fieldCampStaffPanel(){
 const c=warControls()?.rts?.fieldCampStaff;
 if(!c)return '<p>Stand at the table in the center of your field camp’s command tent.</p>';
 const position=(key,title,description,other)=>'<fieldset data-camp-staff="'+key+'"><legend>'+title+'</legend><p>'+description+'</p>'+
  '<label>Captain <select name="captain"><option value="">Unassigned</option>'+
  c.choices.map(r=>'<option value="'+esc(r.id)+'"'+(c[key]===r.id?' selected':'')+
   (r.id===c[other]||r.available<2?' disabled':'')+'>'+esc(r.name)+' ('+Number(r.available)+' available)</option>').join('')+
  '</select></label>'+button('Confirm assignment',{act:'campStaffApply',position:key})+'</fieldset>';
 return '<p>Assign two different captains to defend the camp.</p>'+
  position('gate','Gate watch','Post two soldiers inside and two outside each gate. Speak with the gate captain to set entry permissions.','patrol')+
  position('patrol','Patrols','Groups of two to six sweep the perimeter. After dark they wait inside and respond through the gate that raises the alarm.','gate')+
  '<p>'+Number(c.gates)+' working gates · '+Number(c.gateStaff)+' gate guards posted · '+Number(c.patrols)+' patrol groups</p>';
}
function warCampPanel(){
 const w=warControls(),c=w?.camp;
 if(!c||!c.nearBell&&!c.nearSupply)return '<p>Stand beside the camp supply point or the Muster bell.</p>';
 if(w.rts)return (c.army?'<p>Field camp for '+Number(c.army.total)+' troops · '+Number(c.army.beds)+' four-person tents</p>':'')+'<p>'+Number(c.work?.done??0)+' / '+Number(c.work?.total??0)+' works complete.</p>'+(c.nearSupply?'<div class="replyChoices">'+Object.keys(me().pack??{}).filter(k=>me().pack[k]>0&&(isEdibleFood(k)||['wood','fiber','stone','ore','water'].includes(k))).map(k=>button('Supply '+display(k),{act:'warCampSupply',item:k,quantity:Math.min(10,me().pack[k])})).join(' ')+'</div>':'<p>Visit the camp supply marker to contribute supplies.</p>')+'<p>Speak with your War advisor to command the troops.</p>'+(c.army?'<div class="replyChoices">'+['Sappers, follow me','Sappers, man the engines','Sappers, advance','Sappers, hold','Sappers, attack the siege target','Sappers, stand down'].map(q=>warTalkButton(q)).join(' ')+'</div>':'');
 const gaps=Object.entries(c.work?.missing??{}).map(([k,n])=>n+' '+display(k)).join(', ');
 return '<p>Camp at '+Math.floor(c.x)+', '+Math.floor(c.y)+' · '+esc(display(c.status))+'</p>'+
  '<p>'+Number(c.work?.done??0)+' / '+Number(c.work?.total??0)+' works complete'+(c.work?.next?' · Next: '+esc(display(c.work.next)):'')+'</p>'+
  (gaps?'<p>Current materials needed: '+esc(gaps)+'</p>':'')+
  (distance(me(),c.supplyAt??c)<3?'<div class="replyChoices">'+Object.keys(me().pack??{}).filter(k=>me().pack[k]>0&&(isEdibleFood(k)||['wood','fiber','stone','ore','water'].includes(k))).map(k=>button('Supply '+display(k),{act:'warCampSupply',item:k,quantity:Math.min(10,me().pack[k])})).join(' ')+'</div>':'<p>Visit the supply marker beside the command tent to contribute supplies.</p>')+
  (c.nearBell?(w.watch&&w.status?.bellReady!=null?(w.status.bellReady?warTalkButton('Ring Muster bell'):'<p>Wait for the guard to call “Muster bell ready, sir.”</p>'+(w.status.phase==='resting'?warTalkButton('Prepare to muster'):'')):button('Ring Muster bell',{act:'warPlanMuster'})):'<p>Stand beside the finished Muster bell to summon your regiments.</p>')+
  (w.status?'<p>Army: '+esc(display(w.status.phase??'waiting'))+'</p>':'')+
  (w.status?.defense?'<p>Settlement defense: '+esc(display(w.status.defense.phase))+'</p>':'')+
  '<p>After Prepare for battle, assemble and crew field siege kits toward the enemy settlement. They deploy with the first battle row.</p>'+
  (w.watch?'<p>Use Talk or speak to your War advisor to give field orders.</p>':'<p>Shout Forward march, Hold march, Reverse march, Prepare for battle, At ease, Return to camp, or Mass retreat in Talk.</p>');
}
const buildPurpose={
 jail:'Two lockable cells, staffed by available infantry.' ,
 cemetery:'Employs cemetery workers. Place on the outskirts, beyond the town walls.' ,
 flag:'Claim land and found a settlement.',tent:'Shelter for one resident, even without a claim flag.',hovel:'House two residents.',house:'House three residents.',home:'House four residents.',
 gatherer:'Gather food and water.',well:'Draw water from freshwater.',lumber:'Harvest and deliver timber.',mine:'Extract stone and ore.',
 store:'Store supplies and hire haulers.',granary:'Store food and hire haulers to bring it in.',builder:'Assign builders and supply sites.',market:'Trade goods and send caravans.',bank:'Keep gold and fund civic pay.',
 tavern:'Serve meals and lodge travellers.',school:'Teach the settlement’s children.',smith:'Forge and repair equipment.',posthouse:'Send mail and request a war party.',
 armory:'Store weapons, armor, ammunition and tools. Hire clerks to bring in surplus gear.',trapperYard:'Train trappers and siege crews.',barracks:'Train and equip melee recruits.',range:'Train and equip archers.',university:'Train mages and research upgrades.',
 tower:'Give defenders high ground.',bloomery:'Make charcoal and smelt ore.',joinery:'Shape timber and build furniture.',tannery:'Tan hides into leather.',
 loomhouse:'Spin fiber and weave cloth.',dyehouse:'Dye and finish woven cloth.',pottery:'Fire bricks and pots.',glassworks:'Shape glass and bottles.',
 gristmill:'Mill grain into flour.',bakehouse:'Bake bread and cook pottage.',farmstead:'Grow grain and tend livestock.'
};
function civicBuildBanner(p,test=()=>true){
 const home=territoryAt(s,p.x,p.y),flags=buildingsOf(s,'flag').filter(b=>canBuildProperty(s,p,b)&&test(b));
 return flags.find(b=>b.id===home)??flags.sort((a,b)=>distance(a,p)-distance(b,p)||a.id.localeCompare(b.id))[0]??null;
}
function civicBuildOrders(p,wall){
 const rows=Object.values(s.roadJobs??{}).filter(r=>(r.project==='wall')===wall&&r.phase!=='complete'&&canBuildProperty(s,p,s.buildings[r.flag])).slice(0,20);
 if(!rows.length)return '';
 return '<details open><summary>Active '+(wall?'wall and gate':'road')+' orders ('+rows.length+')</summary>'+
  rows.map(r=>'<p>'+esc(r.fort?FORT_PROJECTS[r.fort.type]?.name??'Fortification':display(r.kind)+' '+(wall?'wall':display(r.tier??'town')+' road'))+
   ' &middot; '+r.i+'/'+r.tiles.length+' &middot; '+esc(r.phase)+' '+button('View active segment',{act:'viewConstruction',id:r.id})+'</p>').join('')+'</details>';
}
function roadBuildTools(p){
 const banner=civicBuildBanner(p,b=>distance(b,p)<=8);
 return '<h3>Road and bridge orders</h3><p class="dim">Equip a shovel and work one dry surface hex at a time for dirt trails. Timber and stone crossings use two endpoints. Major roads carry trade; home lanes reach doorways.</p>'+
  button('Work road hexes',{act:'workedRoadMode'})+
  (banner?'<p class="dim">Materials per segment: '+esc(showQty(roadSectionMaterials(s,'wood')))+' or '+esc(showQty(roadSectionMaterials(s,'stone')))+'.</p>'+
   ['major','town','home'].map(t=>'<div class="row"><span>'+display(t)+' crossing</span><span>'+
    ['wood','stone'].map(k=>button(display(k),{act:'roadmode',id:banner.id,kind:k,tier:t})).join(' ')+'</span></div>').join(''):
   '<p class="dim">Stand within eight tiles of a settlement banner you can build under to order a timber or stone crossing.</p>')+civicBuildOrders(p,false);
}
function marketBuildTools(p){
 if(!s.localDialogue)return '';
 const flag=civicBuildBanner(p,b=>!b.generated&&distance(b,p)<=8);
 return '<div class="row"><span><strong>Market zone</strong><br><small>Mark an outdoor area for trader stalls.</small></span>'+
  (flag?button(flag.marketZone?'Redraw market zone':'Draw market zone',{act:'zoning',id:flag.id}):
   '<span class="dim">Stand near your claim banner.</span>')+'</div>';
}
function fortBuildEntries(p){
 const flag=civicBuildBanner(p),free=s.freePlay===true;
 const walls=['wood','stone'].map(kind=>({id:kind+'Wall',name:display(kind)+' curtain wall',cost:roadSectionMaterials(s,kind),free,perSection:true,
  purpose:'Enclose land, including over existing roads.',unavailable:flag?'':'Claim land to build walls.',
  action:flag?{label:'Stake '+kind+' wall run',act:'wallmode',props:{id:flag.id,kind}}:null}));
 return [...walls,...Object.entries(FORT_PROJECTS).filter(([id])=>id!=='gate').map(([id,q])=>({id:'fort-'+id,name:q.name,cost:fortConstructionMaterials(s,id),free,labor:q.labor,
  purpose:id==='stair'?'Reach the top of a finished wall.':id==='tower'?'Provide a perch for two defenders.':'Turn a finished wall section into a gate, including over a road.',
  action:{label:id==='stair'?'Place stairs':'Choose wall section for '+q.name,act:'fortmode',props:{type:id}}}))];
}
function campGatehouseOption(p){
 const w=Object.values(s.walls??{}).find(o=>o.warCamp&&!o.gate&&distance(o,p)<4.5&&o.owner===p.role);
 return w?'<p class="dim">Camp works: '+button('Build two-door camp gatehouse · '+showQty(warGateMaterials(s,'double')),{act:'warCampReplaceGate',id:w.id,span:'double'})+'</p>':'';
}
function warCaptainOptions(actor){
 if(isRtsRules())return rtsView()?.canAppoint?.includes(actor)?'<p class="replyChoices">'+button("Appoint as War advisor",{act:"rtsAppoint",id:actor})+"</p>":"";
 const company=actor&&warControls()?.status?.regiments?.find(r=>r.captain===actor||r.lieutenant===actor);
 const cap=s.people?.[actor]??Object.values(s.players??{}).find(p=>p.id===actor);
 return company?'<div class="replyChoices">'+(warControls()?.status?.advisor&&cap?warTalkButton('Go home',cap.name+': Go home')+' '+warTalkButton('Form up',cap.name+': Form up'):button('Go Home',{act:'warPlanHome',id:company.id}))+'</div>':warPostCaptainMarkup(warPostData(),actor);
}
function warPaperInventory(p){
 if(isRtsRules())return "";
 return p.warPlanPapers?.length?'<details open><summary>Sealed battle plans</summary>'+
  p.warPlanPapers.map((id,i)=>'<p>Dispatch '+(i+1)+' '+button('Read',{act:'warOpenPlan',id})+' '+button('Drop',{act:'warPlanDrop',id})+'</p>').join('')+'</details>':'';
}

function magicLessonData(n=null){return realmMagicAcademyView(s,me(),n?.id??false);}
function magicTrialSpellForUI(){const l=magicLessonData()?.own?.active;return l?.stage==='field'&&l.kind==='legacy'?l.code:null;}
function magicLessonStatus(p){
 const row=magicLessonData()?.own,lesson=row?.active;
 if(row?.last?.until>s.time)return row.last.text;
 if(lesson?.stage==='escort')return 'Follow '+lesson.teacherName+' out of town, then stand beside them for the '+lesson.name+' field test.';
 if(lesson?.stage==='field')return 'Field test: '+lesson.name+' · '+Math.max(0,3-lesson.retries)+' interruption retries left';
 return '';
}
function magicLessonPane(n){
 const back=button('Back to conversation',{act:'talkPage',kind:''}),v=magicLessonData(n),row=v?.teacher;
 if(!row)return '<p>Speak to a Mage or University worker in person.</p>'+back;
 const lesson=row.active;
 if(lesson){
  const test=lesson.stage==='studied'?button("I'm ready for the field test",{act:'magicLessonAction',op:'test',teacher:n.id,id:lesson.id}):'';
  const scroll=lesson.stage==='scroll'?'<p>Use the lesson scroll from Inventory and stay still for '+lesson.duration+' seconds, then come back here.</p>':'';
  return '<h3>'+esc(lesson.name)+'</h3><p>'+esc(lesson.stageLabel)+'</p>'+scroll+test+
    button('Set this lesson aside',{act:'magicLessonAction',op:'discard',id:lesson.id})+back;
 }
 if(row.hasOtherLesson)return '<p>Finish your lesson with '+esc(v.own?.active?.teacherName??'your other teacher')+' first.</p>'+back;
 const letters={E:'Earth',A:'Air',F:'Fire',W:'Water'};
 const group=(kind,name)=>{
  const lessons=row.offers.filter(o=>o.kind===kind);
  if(!lessons.length)return '';
  const opts=lessons.map(l=>{
   const sequence=l.kind==='spell'?[...l.code].map(x=>letters[x]).join(' → ')+(l.time?' · '+l.time+'s of funded channeling':''):l.kind==='element'?'Add '+letters[l.code]+' while channeling.':'Demonstrate this spell from your spellbook.';
   const state=l.grade===100?'Passed · 100%':l.wait?'Failed · 50% · retest in '+l.wait+' in-game hours':l.grade===50?'Eligible to retake · 50%':l.requirement??'';
   const act=!l.wait&&l.grade!==100?button(l.grade===50?'Arrange a retest':'Ask for a lesson scroll',{act:'magicLessonAction',op:'ask',lesson:l.key,teacher:n.id}):'';
   return '<div class="row"><span><strong>'+esc(l.name)+'</strong><br><small>'+esc(sequence)+(state?'<br>'+esc(state):'')+'</small></span>'+act+'</div>';
  }).join('');
  return '<details'+(kind==='element'?' open':'')+'><summary>'+esc(name)+'</summary>'+opts+'</details>';
 };
 return '<h3>Magic lessons</h3><p>Study a scroll without moving, then return to me for a field test. I can only teach magic I know.</p>'+group('element','Elements and cantrips')+group('spell','Elemental spells')+group('legacy','Spellbook spells')+back;
}
function researchTownName(flag){
 const town=Object.values(s.director?.towns??{}).find(t=>t.flag===flag);
 return town?.name??s.buildings[flag]?.label??factionVisuals(s).banner(flag)?.name??'this settlement';
}
const researchStateLabels={queued:'Queued',waiting:'Waiting for the mage',travel:'Walking to the university',travelling:'Walking to the university',studying:'Studying',active:'Studying',paused:'Paused',complete:'Complete'};
function studyWorkTime(amount){
 if(!Number.isFinite(amount))return '';
 const sec=Math.max(1,Math.ceil(amount/REALM_PLAY_RATE));
 const minutes=Math.floor(sec/60),seconds=sec%60;
 return (minutes?minutes+' min'+(seconds?' '+seconds+' s':''):seconds+' s')+' active study';
}
function researchMageRow(n){
 if(!n?.id)return null;
 if(mode==='live')return s.settlementResearchView?.mages?.[n.id]??null;
 if(n.unit?.kind!=='magic'&&s.buildings[n.job]?.type!=='university'&&s.buildings[n.unit?.base]?.type!=='university')return null;
 return realmResearchView(s,me(),n.id).mage??null;
}
function researchTownRow(flag){
 if(!flag)return null;
 return (mode==='live'?s.settlementResearchView:realmResearchView(s,me()))?.towns?.[flag]??null;
}
function researchJobRows(book){
 return (book?.jobs??[]).map(job=>{
  const pc=Number.isFinite(job.total)&&job.total>0?Math.min(100,Math.max(0,Math.floor(100*job.progress/job.total))):0;
  const state=researchStateLabels[job.state]??job.state??'Queued';
  return '<li><strong>'+esc(realmResearchTitle(job.type,job.tier))+'</strong> <span>'+esc(state)+'</span>'+
   '<progress max="100" value="'+pc+'" aria-label="'+esc('Study progress for '+realmResearchTitle(job.type,job.tier))+'"></progress>'+
   '<small>'+pc+'%'+(Number.isFinite(job.remaining)&&job.remaining>0?' · '+esc(studyWorkTime(job.remaining))+' left':'')+
   (s.people[job.mage]?.name?' · '+esc(s.people[job.mage].name):'')+'</small></li>';
 }).join('');
}
function universityResearchPane(n){
 const back=button('Back to conversation',{act:'talkPage',kind:''}),row=researchMageRow(n);
 if(!row)return '<p>Talk to an employed mage from a finished University to commission an upgrade study.</p>'+back;
 const pane=dialogContext,book=researchTownRow(row.flag),jobs=researchJobRows(book);
 const opts=(row.options??[]).filter(o=>(Object.hasOwn(BUILD,o.type)||o.type===realmHousingStudy)&&o.tier<=MAX_BUILDING_LEVEL).slice().sort((a,b)=>realmResearchTitle(a.type,a.tier).localeCompare(realmResearchTitle(b.type,b.tier)));
 const choice=opts.find(o=>o.type===pane.researchType&&o.enabled)??opts.find(o=>o.enabled)??opts[0];
 const options=opts.map(o=>'<option value="'+esc(o.type)+'"'+(o.type===choice?.type?' selected':'')+(!o.enabled?' disabled':'')+'>'+
  esc(realmResearchTitle(o.type,o.tier)+(!o.enabled?' · '+(o.reason??'Unavailable'):''))+'</option>').join('');
 const detail=choice?.duration>0?'<p class="dim">Estimated work: '+esc(studyWorkTime(choice.duration))+'. The mage needs time at the University.</p>':'';
 const form=options?'<form id="universityResearchForm" class="university-research-form"><label for="universityResearchType">Structure to study</label>'+
  '<select name="structure" id="universityResearchType"'+(!opts.some(x=>x.enabled)||pane.researchBusy?' disabled':'')+'>'+options+'</select>'+
  detail+'<button class="prim" type="submit"'+(!row.available||!choice?.enabled||pane.researchBusy?' disabled':'')+'>Ask mage to study</button></form>':'<p>No further structural upgrades are available to study.</p>';
 return '<section class="university-research" aria-label="University research"><h3>Study a building upgrade</h3>'+
  '<p>Discover the next level for one building type in '+esc(researchTownName(row.flag))+
  '. When the study finishes, you can upgrade existing buildings there. Research the Hut to start permanent housing, then Hovel and House. Tents always remain available.</p>'+
  '<p class="dim">When not studying buildings, qualified mages seek physical writing materials and inscribe known spells. Completed magic is sent to settlement vendors.</p>'+
  (row.reason?'<p class="dim">'+esc(row.reason)+'</p>':'')+form+(jobs?'<h4>Current studies</h4><ul class="research-job-list">'+jobs+'</ul>':'')+'</section>'+back;
}
function universityResearchLedger(b){
 if(b.type!=='university')return '';
 const flag=b.flag,book=researchTownRow(flag);
 if(!book)return '';
 const roster=Object.values(s.people??{}).filter(n=>n.hp>0&&
  (n.unit?.base===b.id||n.job===b.id)&&researchMageRow(n)).sort((a,b)=>String(a.name).localeCompare(String(b.name)));
 const rows=researchJobRows(book),unlocked=Object.entries(book.unlocked??{}).filter(([k,t])=>k===realmHousingStudy?t>=1:Object.hasOwn(BUILD,k)&&t>1);
 return '<section class="university-research" aria-label="University research ledger"><h3>Building research</h3>'+
  (unlocked.length?'<p><strong>Researched blueprints:</strong> '+esc(unlocked.map(([k,t])=>realmResearchTitle(k,t)).sort().join(', '))+'</p>':'<p>No building upgrades researched here yet.</p>')+
  (rows?'<ul class="research-job-list">'+rows+'</ul>':'')+
  (roster.length?'<p>Ask an employed mage in person to start another study.</p><div class="replyChoices">'+
   roster.map(n=>button('Speak to '+n.name,{act:'converse',id:n.id})).join(' ')+'</div>':'<p>No employed mage is available here. Recruit a mage at the University, then speak to them.</p>')+'</section>';
}
$('body').addEventListener('change',e=>{
 if(e.target.id!=='universityResearchType'||dialogContext?.page!=='buildingResearch')return;
 dialogContext.researchType=e.target.value;
 body();$('universityResearchType')?.focus({preventScroll:true});
});
$('body').addEventListener('submit',async e=>{
 const pane=dialogContext,form=e.target;
 if(form.id!=='universityResearchForm'||pane?.which!=='resident'||pane.page!=='buildingResearch')return;
 e.preventDefault();if(pane.researchBusy)return;
 const row=researchMageRow(s.people[pane.context]),type=form.elements.structure?.value;
 const choice=row?.options?.find(q=>q.type===type&&q.enabled);
 if(!row?.available||!choice)return;
 pane.researchType=type;pane.researchBusy=true;
 const submit=form.querySelector('button[type=submit]');if(submit)submit.disabled=true;
 try{
  if(await action({action:'settlementResearch',mode:'queue',person:pane.context,type,tier:choice.tier})&&dialogContext===pane)
   delete pane.researchType;
 }finally{
  pane.researchBusy=false;
  if(dialogContext===pane)body();
 }
});

function buildingUpgradePane(b,allowed){
 if(!s.buildingLevels)return '';
 const l=buildingLevel(b),job=Object.values(s.construction??{}).find(q=>q.target===b.id),next=buildingLevelQuote(s,b);
 const service=JOBS[b.type]||MILITARY[b.type]||b.type==='trapperYard';
 const staffing=service&&workplaceStaffing(s,b);
 const housing=realmHousingTier(b.type),lines=[housing===0?'Canvas shelter (no level)':'Level '+l+' / '+MAX_BUILDING_LEVEL];
 if(staffing)lines.push(workplaceStaffLabel(staffing));
 if(service||b.type==='well')lines.push('Work rate '+Math.round(buildingWorkRate(b)*100)+'%');
 lines.push('Health '+Math.ceil(b.hp)+' / '+buildingHealthLimit(b));
 const allowedUpgrade=allowed&&canUpgradeRealmBuilding(s,me(),b);
 const housingAction=!allowedUpgrade?'':job?button('View '+display(job.housingTree?job.type:b.type)+' upgrade',{act:'viewConstruction',id:job.id}):
   next?.needsResearch?'<p class="dim">'+esc(next.reason)+'</p>' : next?
    button('Upgrade to '+display(next.type)+' (Level '+next.to+')',{act:'upgrade',id:b.id})+
    '<p class="dim">'+esc(showQty(next.cost))+' · '+next.labor+' s labor</p>':housing===MAX_BUILDING_LEVEL?'<p class="dim">Maximum level reached.</p>':'';
 const upgrade=housing>=0?housingAction:!allowedUpgrade?'':job?.levelTo?button('View Level '+job.levelTo+' upgrade',{act:'viewConstruction',id:job.id}):
   next&&!job&&next.needsResearch?'<p class="dim">'+esc(next.reason??('Ask a University mage to research '+display(b.type)+' Level '+next.to+'.'))+'</p>':
   next&&!job?button('Upgrade to Level '+next.to,{act:'upgradeBuildingLevel',id:b.id})+
   '<p class="dim">'+esc(showQty(next.cost))+' · '+next.labor+' s labor'+(service?' · '+(next.to*2)+' worker slots':'')+(['store','granary','armory'].includes(b.type)?' &middot; '+realmStoreCapacity({type:b.type,buildingLevel:next.to},s).toLocaleString('en-US')+(b.type==='granary'?' food-unit capacity':' item capacity'):'')+'</p>':
  !next?'<p class="dim">Maximum level reached.</p>':'';
 return '<section aria-label="Building level and upgrades"><p class="dim">'+esc(lines.join(' · '))+'</p>'+upgrade+'</section>';
}

function settlementLivestockPanel(b){
 const pen=b.livestockZone;
 const herd=typeof pen?.herd==='number'?pen.herd:Array.isArray(pen?.herd)?pen.herd.length:0;
 const state=pen?.status??'Mark at least three corners on claimed land with a clear approach to a nearby road.';
 const cost=pen?.cost,progress=pen?.change==='redraw'||pen?.change==='resite';
 const act=!pen?'Designate livestock zone':pen.change==='redraw'?'Redraw livestock zone':pen.change==='resite'?'Choose another livestock site':'Move livestock zone';
 return '<section aria-label="Livestock zone" class="university-research"><h3>Livestock zone</h3><p>'+esc(state)+'</p>'+
  (pen?'<p class="dim">Herd: '+herd+(Number.isFinite(pen.capacity)?' / '+pen.capacity:'')+
   (pen.pending?' · Replacement enclosure marked':'')+'</p>':'')+
  (cost&&Object.keys(cost).length?'<p class="dim">Fence materials remaining: '+esc(showQty(cost))+'</p>':'')+
  '<p class="dim">Citizens build the fence and a gate facing the nearest usable road. Employed herders lead unclaimed animals into the finished pen.</p>'+
  (progress?'<p class="dim">Built: '+pen.builtParts+' / '+pen.totalParts+' pieces. '+(pen.change==='redraw'?'You can redraw the outline before work starts.':'Choose a clear site if you need to move this unfinished fence.')+'</p>':'')+
  (pen?.lock?'<p class="dim">'+esc(pen.lock)+'</p>':button(act,{act:'livestockZoning',id:b.id}))+
  (pen&&canManageFactionJobs(s,me(),b)?'<h4>Livestock trade</h4><p class="dim">Herders can take surplus animals to market and buy stock for the enclosure using the public Bank.</p>'+
   button(pen.tradeEnabled?'Pause town livestock trade':'Allow town livestock trade',{act:'livestockZoneTrade',id:b.id,enabled:pen.tradeEnabled?'no':'yes'}):'')+'</section>';
}

function buildingPane(b){
 if(b?.type==='flag'&&b.estateUnclaimed&&b.hp>0)return '<p>This banner is vacant. Claim its former territory and remaining settlement property.</p>'+button('Claim abandoned settlement',{act:'estateClaimBanner',id:b.id});
 if((b?.estateUnclaimed||b?.estateLoose)&&b.flag==null&&b.hp>0)return '<p>This property has no owner.</p>'+button('Claim abandoned property',{act:'estateClaimProperty',id:b.id});
 if(!b)return '<p>This structure no longer exists.</p>';
 const n=Object.values(s.people).filter(n=>n.job===b.id||n.home===b.id||n.unit?.base===b.id);
 if(b.hp<=0)return '<p>This building has been demolished or destroyed.</p>';
 if(hostileSettlementCivic(s,me(),b)){
  const w=warControls(),capturable=(w?.rts?.capturable??w?.status?.capturable)===b.id;
  const town=b.type==='flag'&&Object.values(s.director?.towns??{}).find(t=>t.flag===b.id),camp=town?.kind==='warcamp';
  if(capturable)return '<p>The settlement has surrendered and its survivors have laid down their arms.</p>'+button('Claim this settlement',{act:'warCaptureTown',id:b.id});
  if(camp&&!Object.values(s.foes).some(n=>n.hp>0&&!n.dead&&(territoryAt(s,n.x,n.y)===b.id||distance(n,b)<6)))
   return '<p>The hostile camp is undefended.</p>'+(nomadCapturePanel(town)||button('Claim camp',{act:'captureCamp',id:b.id}));
  return '<p>This settlement is hostile. Capture it before building here or using its services.</p>';
 }
 const mayBuild=canBuildProperty(s,me(),b),mayUse=canUseFactionService(s,me(),b)||realmTownWorkView(s,me())?.workplace===b.id&&realmTownWorkView(s,me())?.shift.open;
 let top=(b.door?.lockBroken||b.door?.hingeBroken?'<p class="dim">Door hardware damaged.</p>'+button('Repair door hardware · 1 iron fitting',{act:'doorChoice',id:b.id,mode:'repairHardware'}):'')+townWorkBuilding(me(),b)+(s.buildingLevels?buildingUpgradePane(b,mayBuild):'<p class="dim">Health '+Math.ceil(b.hp)+' · '+n.length+' assigned or resident</p>')+propertyStaffing(b)+businessManagementPanel(b)+hostClaimControl(b)+furnishingPanel(b)+propertyTaxPanel(b);
 if(HOUSING.includes(b.type)&&mayBuild&&b.door?.hp>0&&!b.door?.open&&!architectureDoorless(b))top+='<p>'+button(b.door.concealed?'Remove concealed door facing':'Conceal closed door · 2 wood',{act:'doorChoice',id:b.id,mode:b.door.concealed?'unconceal':'conceal'})+'</p>';
 if(HOUSING.includes(b.type)&&mayBuild&&b.door?.hp>0&&!b.door.open&&!b.door.concealed&&!architectureDoorless(b))top+='<p>'+button(b.door.crevice?'Seal shooting slit · 1 wood':'Fit one-inch shooting slit · 1 wood',{act:'doorChoice',id:b.id,mode:b.door.crevice?'sealCrevice':'crevice'})+'</p>';
 if(b.type==='university')top+=universityResearchLedger(b);
 if(ownsPurchasedBusiness(s,me(),b))top='<details open><summary>My business stock</summary>'+storage(b,true)+'</details>'+top;
 if(!mayUse&&!['flag','tavern','school','well'].includes(b.type)&&!HOUSING.includes(b.type))
  return b.type==='market'?top+'<p class="dim">Public livestock offers. Other market services require faction permission.</p>'+animalCounter(b):top+'<p>This faction has not given you Interaction permission.</p>';
 if(b.type==='cemetery'){
  const marks=(Array.isArray(s.cemeteryScene)?s.cemeteryScene:cemeteryScene(s,me())).filter(g=>g.id.startsWith(b.id+':'));
  const piles=marks.filter(g=>g.kind==='pile'&&!g.type),hostiles=marks.filter(g=>g.kind==='pile'&&g.type),graves=marks.filter(g=>g.kind==='grave');
  const hostileTypes=new Map();
  for(const row of hostiles)hostileTypes.set(row.type,(hostileTypes.get(row.type)??0)+row.count);
  return top+'<p>Cemetery workers collect the dead, leave their belongings for haulers, and tend the graves beyond town.</p>'+
   (piles.length?'<p><b>Body piles:</b> '+piles.map(q=>Math.min(10,q.count??0)+'/10').join(' · ')+'</p>':'')+
   (hostileTypes.size?'<p><b>Awaiting processing:</b> '+[...hostileTypes].map(([type,n])=>esc(type)+' '+n).join(' · ')+'</p>':'')+
   (graves.length?'<p><b>Visible graves:</b> '+graves.filter(q=>q.state==='occupied').length+' occupied · '+
    graves.filter(q=>q.state==='empty').length+' empty · '+graves.filter(q=>q.state==='collapsed').length+' collapsed</p>':'');
 }
 if(b.type==='jail'){
  const cells=realmJailCellView(s,me(),b);
  return top+'<p>Available melee soldiers are posted here. Unlock occupied cells from beside their doors in the corridor.</p>'+cells.filter(c=>c.locked).map(c=>button('Unlock cell '+(c.i+1),{act:'jailUnlock',id:b.id,cell:c.i})).join(' ');
 }
 if(b.type==='posthouse'&&s.warPlanning===1)return top+button('Speak to a Post Office worker',{act:'warOpenPost',id:b.id});
 if(b.type==='flag'){
  const roles=realmTownJobOptions(s,me(),b,true);
  if(roles.length)top+='<details><summary>Take a shift</summary><p>Choose a job for your own character at this settlement.</p>'+
   townJobButtons(roles,b.id)+'</details>';
  const style=factionVisuals(s).banner(b.id);
  if(style)top+='<p><span style="color:'+style.color+'">&#9670;</span> <b>'+esc(style.name)+'</b></p>';
  const w=warControls(),town=Object.values(s.director?.towns??{}).find(t=>t.flag===b.id),camp=town?.kind==='warcamp'?town:null;
  if((w?.rts?.capturable??w?.status?.capturable)===b.id)return top+'<p>The settlement has surrendered and its survivors have laid down their arms.</p>'+button('Claim this settlement',{act:'warCaptureTown',id:b.id});
  if(w?.governor?.flag===b.id){
   const ruler=s.people[w.governor.regent]??w.governor.candidates.find(n=>n.id===w.governor.regent);
   const choices=w.governor.candidates.filter(n=>n.id!==w.governor.regent);
   top+='<h3>Stand-in king</h3>'+(ruler?'<p>'+esc(ruler.name)+'</p>'+button('Leave the seat vacant',{act:'warAppointGovernor',id:b.id,person:'vacant'}):'<p>The seat is vacant. You can leave it that way or appoint a surviving captain.</p>')+
    (choices.length?'<div class="replyChoices">'+choices.map(n=>button('Appoint '+n.name,{act:'warAppointGovernor',id:b.id,person:n.id})).join(' ')+'</div>':'<p class="dim">No unassigned captains are available.</p>');
  }
  if(camp){
   const guards=Object.values(s.foes).filter(n=>n.hp>0&&!n.dead&&
    (territoryAt(s,n.x,n.y)===b.id||distance(n,b)<6)).length;
   return top+'<p><b>'+esc(camp.name)+'</b> · '+esc(camp.faction)+'</p><p>'+
    (guards?guards+' hostile '+(guards===1?'defender remains.':'defenders remain.'):'The banner is undefended. Claim it to retain the surviving buildings and stock.')+'</p>'+
    (!guards?(nomadCapturePanel(camp)||button('Claim camp',{act:'captureCamp',id:b.id})):'');
  }
  const legacy=Object.values(s.claims??{}).filter(x=>x===b.id).length;
  return top+'<p>'+territoryCount(s,b.id)+' hex tiles claimed'+(legacy?' · '+legacy+' legacy regions retained':'')+'.</p>'+
   (mayBuild?settlementLivestockPanel(b):'');
 }
 if(b.type==='school'){
  const pupils=Object.values(s.people).filter(n=>n.hp>0&&!n.dead&&n.child&&n.inside===b.id);
  const teacher=n.find(job=>job.hp>0&&!job.dead&&job.job===b.id);
  return top+'<p>Children attend in the morning, then return to their families.</p><p>Teacher: '+
   (teacher?esc(teacher.name??'Assigned'):'Unassigned')+' · Pupils in class: '+pupils.length+'</p>';
 }
 if(b.type==='well'){
  const intake=wellWaterStatus(s,b);
  return top+'<p>A shallow well taps nearby freshwater for your Gatherers. One draw takes 0.1 depth from the linked supply.</p>'+
   (intake?'<p>Current intake: '+intake.units+' draw'+(intake.units===1?'':'s')+' left. Another nearby intake may still have water.</p>':'<p>The well is dry. It needs a nearby connected freshwater source.</p>')+
   (intake&&canReachWell(s,me(),b)?button('Draw 1 Water',{act:'drawWell',id:b.id}):'');
 }
 if(HOUSING.includes(b.type))return top+'<p>Capacity '+BUILD[b.type][3]+'. Travellers inspect the town and only move in if food and water are stocked.</p>';
 const station=industryStation(b.type);
 const workshop=station?industryPane(s,me(),b,{button,esc,display,available:realmCraftInventory(s,me()),context:dialogContext})+(['joinery','loomhouse'].includes(b.type)&&me().inside===b.id&&!houseLevel(me())&&canUseFactionService(s,me(),b)?packStationLink({id:b.id,station:'building'}):''):'';
 if(scripted()&&b.type==='tavern')return top+(me().inside!==b.id?'<p>Open the door and enter to see the menu.</p>':'<p>The counter keeper serves arriving customers, while serving staff circulate and supply the kitchen. The banker collects '+civicTownPolicy(s.buildings[b.flag]).tavernLevy+'% of sales each evening.</p><h3>Staff on site</h3><p>'+Object.values(s.people??{}).filter(n=>n.hp>0&&n.job===b.id&&n.inside===b.id).map(n=>esc(n.name)+' · '+(tavernStaffRole(n)==='server'?'Serving staff':'Counter keeper')).join('<br>')+'</p>'+(b.tavernBatch?'<p class="dim">Preparing '+esc(display(b.tavernBatch.item))+' · '+Math.max(0,Math.ceil(b.tavernBatch.ready-s.time))+' s until ready</p>':'')+'<h3>Food &amp; drink</h3>'+Object.keys(TAVERN_MENU).map(k=>{const price=tavernPrice(s,b,k);return '<div class="row"><span>'+esc(display(k))+' · '+(b.stock[k]??0)+' available</span>'+((b.stock[k]??0)>0?button('Buy · '+price+'g',{act:'tavernBuy',id:b.id,item:k,quote:price}):'<small>Sold out</small>')+'</div>';}).join('')+workshop);
 if(scripted()&&b.type==='smith')return top+(me().inside===b.id?civicForgeStock(b)+localForge(b)+workshop:'<p>Enter the forge to use the smithing equipment or talk to the smith.</p>'+workshop);
 if(b.type!=='smith'&&workshop)return top+workshop+(['joinery','tannery'].includes(b.type)&&me().inside===b.id&&!houseLevel(me())?
  renderRealmWorkshopParts(s,me(),{id:b.id,kind:b.type},{button,available:realmCraftInventory(s,me())}):'');
 if(b.generated){
  const t=Object.values(s.director?.towns??{}).find(t=>t.flag===b.flag);
  if(b.type==='market'&&t&&visualRoom()?.id===b.id){
   if(scripted())return top+localCounter(t);
   const stock=townMarketStock(s,t.flag);
   return top+'<p>'+esc(t.name)+' trading counter</p>'+COMMODITIES.filter(k=>k!=='gold'&&(stock[k]||me().pack[k])).map(k=>'<div class="row"><span>'+esc(display(k))+' · '+(stock[k]??0)+' here</span>'+
    (stock[k]?button('Buy',{act:'barter',mode:'buy',id:t.id,item:k}):'')+(me().pack[k]?button('Sell',{act:'barter',mode:'sell',id:t.id,item:k}):'')+'</div>').join('');
  }
  return top+'<p>This building belongs to '+esc(t?.name??'the local leader')+'.</p>'+(b.type==='market'?animalCounter(b):'');
 }
 if(b.type==='market')return top+market(b);
 if(['store','granary','bank','armory'].includes(b.type))return storage(b)+top+(b.type==='bank'&&s.localDialogue?'<p class="dim">Deposit gold to fund wages. Workers collect at dusk; any unpaid balance carries forward.</p>':'');
 if(b.type==='smith'){
  return top+'<p>Self-forge from your pack, or commission legendary work. A smith gathers storehouse materials on foot and works over several days.</p>'+
   (b.queue.length?'<p>'+b.queue.length+' queued · '+esc(display(b.queue[0].item))+' · '+Math.floor(b.queue[0].progress/realmCommissionSeconds(s)*100)+'%</p>':'')+
   storage(b)+Object.entries(GEAR).filter(([k,g])=>k!=='shepherdCrook'&&!g.spellMedia).map(([k,g])=>'<div class="row"><span>'+esc(g.name)+'<small>'+esc(showQty(realmCost(s,g.cost,'gearCost')))+'</small></span>'+
    button('Forge yourself',{act:'forge',id:b.id,item:k,self:1})+button('Commission (pack)',{act:'forge',id:b.id,item:k,source:'pack'})+button('Commission (town)',{act:'forge',id:b.id,item:k,source:'town'})+'</div>').join('');
 }
 if(MILITARY[b.type]||b.type==='trapperYard'){
  const m=MILITARY[b.type]??MILITARY.barracks,people=Object.values(s.people).filter(x=>x.flag===b.flag&&x.settled&&!x.party&&!x.unit&&x.hp>0);
  const kits=s.armory===1?realmArmoryStatus(s,b.flag).ready[m.line]??0:null;
  const description=kits===null?'Recruits collect '+m.arms.map(display).join(' / ')+' and '+m.armor.map(display).join(' / ')+' from the storehouse.':
   'Complete '+m.line+' kits ready: '+kits+'. Each new recruit needs a matching weapon and '+display({melee:'armor',ranged:'leathers',magic:'robes'}[m.line])+'.'+(kits?'':' Ask your advisor or blacksmith to commission the missing gear.');
  return top+'<p>'+esc(description)+'</p>'+(b.type==='trapperYard'?'<p>Trappers clear campgrounds, build tents and walls, and assemble and crew siege equipment.</p>':'')+
   people.map(n=>'<div class="row"><span>'+esc(n.name)+'</span>'+button('Recruit',{act:'recruit',id:b.id,person:n.id})+'</div>').join('');
 }
 if(b.type==='builder')return top+'<p>Assign residents here as Builders. They pick up supplies from your Storehouse and walk them to staked buildings, roads, bridges and walls before working.</p>'+
  Object.values(s.people).filter(n=>n.job===b.id&&n.hp>0).map(n=>'<p>'+esc(n.name)+'</p>').join('');
 if(b.type==='tower')return top+'<p>Up to two archers can fire from this watchtower. It has no attack of its own.</p>';
 return top+'<p>Workers bring their output to the ground next to this building. Storehouse haulers collect it.</p>';
}
function sitePane(q){
 const p=me(),quest=p.quests[q.id],market=s.known[q.id],gold=p.pack.gold??0;
 return '<p>'+display(q.kind)+' · Your gold: '+gold+'</p>'+
 (quest?'<h3>'+esc(quest.name)+'</h3><p>'+esc(quest.kind==='supplies'?'Bring '+quest.qty+' '+display(quest.item):quest.kind==='scout'?'Survey '+nice(quest.target.x)+', '+nice(quest.target.y):'Hunt near '+nice(quest.target.x)+', '+nice(quest.target.y))+'</p>'+
  (quest.state==='offered'?button('Accept quest',{act:'quest',id:q.id,choice:'accept'}):quest.state==='active'?button('Turn in quest',{act:'quest',id:q.id,choice:'finish'}):'<p>Complete.</p>'):'')+
 '<h3>Trading post</h3>'+renderRealmShop(s,p,q,dialogContext,realmTradePrice);
}
function worldLedger(){
 const towns=Object.values(s.director?.towns??{});
 const known=t=>!!t&&(explored(me(),t.x,t.y)||!t.generated);
 const places=towns.filter(known).slice(-24);
 const wars=Object.values(s.director?.wars??{}).filter(w=>w.state==='active'||w.state==='truce').slice(-8);
 const pacts=Object.values(s.director?.alliances??{}).filter(w=>w.until>s.time&&s.director.towns[w.a]?.faction===w.originFaction&&s.director.towns[w.b]?.faction===w.targetFaction).slice(-8);
 const missions=Object.values(s.director?.events??{}).filter(e=>!e.finished&&known(s.director.towns[e.plan.origin])).slice(-8);
 const orcCampaigns=Object.values(s.director?.orcPacts??{}).filter(q=>q.leaders?.some(id=>known(s.director.towns[id]))).slice(-6);
 const crowns=Object.values(s.crowns??{}).filter(c=>!c.ended&&known(s.director.towns[c.town])).slice(0,12);
 const crownLines=crowns.map(c=>{
  const seat=s.director.towns[c.town],king=s.people[c.king],campaign=c.campaign,target=campaign&&s.director.towns[campaign.target];
  const phase={muster:'Mustering regiments',march:'Marching in column',deploy:'Forming the battle line',charge:'Charge ordered',return:'Returning',resolved:'Campaign ended'}[campaign?.phase];
  const muster=campaign?.phase==='muster'?(campaign.ready??(campaign.regiments??[]).filter(r=>r.arrivedAt!=null).length)+' / '+(campaign.total??campaign.regiments?.length??0)+' regiments arrived':null;
  return '<p><b>'+esc(king?'King '+king.name:c.king?'The Crown':'Crown vacant')+'</b> · '+esc(seat.name)+(phase?' · '+esc(phase):'')+(muster?' · '+esc(muster):'')+(phase&&known(target)?' · '+esc(target.name):'')+'</p>';
 });
 const royalMissions=Object.values(s.director?.royalRegiments??{}).filter(r=>r.mission&&places.some(t=>t.flag===r.flag)).slice(-8);
 const coalitionLine=q=>{
  const names=q.leaders.map(id=>{const t=s.director.towns[id];return known(t)?t.name:'Unknown hold';}).join(' / ');
  const n=q.captured??q.captures?.length??0;
  const text=q.state==='feud'?'Chieftains at war':q.state==='ceasefire'?'Chieftains in a temporary ceasefire':
   Number.isInteger(q.goal)?'Joint campaign · '+n+'/'+q.goal+' settlements captured':'Joint campaign';
  return '<p><b>'+esc(names)+'</b> · '+esc(text)+'</p>';
 };

 if(!places.length&&!wars.length&&!orcCampaigns.length)return '';
 return '<hr><h3>World chronicle</h3>'+
  places.map(t=>'<p><b>'+esc(t.name)+'</b> · '+esc(t.kind==='warcamp'?(t.warKind??'Goblin')+' camp · '+t.faction+' · '+display(t.stage):display(t.stage??t.kind))+
   (t.kind==='warcamp'?' · '+t.roster.filter(id=>s.foes[id]?.hp>0).length+' members':
   (t.captain&&s.people[t.captain]?' · '+(isCivicCaptain(s.people[t.captain])?'Captain ':'Watch commander ')+esc(s.people[t.captain].name??'of the Watch'):'')+
   (t.regent&&s.people[t.regent]?' · Stand-in king '+esc(s.people[t.regent].name):'')+
   (t.advisor&&s.people[t.advisor]?' · Advisor '+esc(s.people[t.advisor].name):'')+(t.army?.size?' · '+t.army.size+' armed residents':'')+(t.wallLayers?.length?' · '+t.wallLayers.length+' wall belts':''))+'</p>').join('')+
  missions.map(e=>'<p>'+esc(s.director.towns[e.plan.origin].name+' · '+e.plan.title+' · '+(e.roadContact?'Fighting on the road':({assemble:'Preparing',load:'Loading supplies',outbound:'On the road',resolve:'At destination',return:'Returning',unload:'Reporting back'}[e.stage]??display(e.stage))))+'</p>').join('')+
  crownLines.join('')+
  royalMissions.map(r=>'<p>'+esc((s.people[r.captain]?.name??'Captain')+' · '+({escort:'Escorting a caravan',hunt:'Hunting hostiles',camp:'Manning a protective camp',campaign:'Royal muster'}[r.mission.kind]??'Regiment duty')+' · '+display(r.mission.stage))+'</p>').join('')+
  orcCampaigns.map(coalitionLine).join('')+
  pacts.map(w=>{const a=s.director.towns[w.a],b=s.director.towns[w.b];return known(a)||known(b)?'<p>'+esc(a.name+' / '+b.name)+' · Allied</p>':'';}).join('')+
  wars.map(w=>{const a=s.director.towns[w.origin],b=s.director.towns[w.target];return known(a)||known(b)?'<p>'+esc((a?.name??'Unknown')+' / '+(b?.name??'Unknown'))+' · '+(w.state==='active'?'At war':'Truce')+'</p>':'';}).join('');
}
function summary(){
 const camps=buildingsOf(s,'flag').filter(x=>!x.generated);
 const pending=Object.values(s.construction??{}).filter(q=>q.role===role);
 const queue=pending.length?'<h3>Construction</h3>'+pending.map(q=>'<div class="row"><span>'+esc(display(q.type))+' · '+(q.work>=q.labor?'Labor complete':Math.floor(q.work/q.labor*100)+'% labor')+' <small>'+esc(q.state)+'</small></span>'+
  button('View site',{act:'viewConstruction',id:q.id})+' '+button('Walk there',{act:'goto',x:q.x,y:q.y})+'</div>').join(''):'';
 const names=camps.map(b=>'<h3>'+esc(s.founding)+' · Banner '+b.id+'</h3><p>'+
   Object.values(s.people).filter(n=>n.settled&&!n.party&&n.flag===b.id&&n.hp>0).length+' residents · '+
   buildingsOf(s,null,b.id).length+' structures</p>'+
   buildingsOf(s,null,b.id).map(a=>'<div class="row"><span>'+display(a.type)+' · '+nice(a.x)+', '+nice(a.y)+(JOBS[a.type]?'<small>'+workplaceStaffBadge(workplaceStaffing(s,a))+'</small>':'')+'</span>'+button('Walk there',{act:'goto',x:doorPoint(a,.65).x,y:doorPoint(a,.65).y})+
   button('View',{act:'view',id:a.id})+'</div>').join('')+
   Object.values(s.people).filter(n=>n.flag===b.id).map(n=>'<p>'+esc(n.name)+' · '+esc(n.bed?'Resting':n.party?'Party companion':n.unit?n.unit.kind:n.advisor?'Advisor':n.civicMerchant?'Market vendor':n.inside?'Indoors':n.task?.kind??(s.buildings[n.job]?display(s.buildings[n.job].type):n.mode))+'</p>').join(''));
 return queue+(names.join('')||'<p>Build a claim flag to found a settlement.</p>');
}
const choice=(label,id,what,extra={})=>button(label,{act:'localReply',id,choice:what,...extra});
function localTown(id,t){
 if(!t)return '<p>No leader is available.</p>';
 const n=s.people[t.leader], opts={banner:'yes'};
 return '<p><b>'+esc(t.name)+'</b> · '+esc(n?.name??'The leader')+' · Relations '+(t.relation??0)+(t.pact?' · Allied':'')+'</p>'+interactionBoard(interactionGroup('Conversation',
  choice('Tell me about this settlement',id,'town',opts)+' '+choice('Where can I trade?',id,'trade',opts)),interactionGroup('Relations',
  choice('Offer 3 food as a gift',id,'gift',opts)+' '+choice(t.pact?'Ask about our alliance':'Propose an alliance',id,'pact',opts)+' '+choice('Ask for reinforcements',id,'reinforcements',opts)+
  (Object.values(s.director.towns).some(v=>v.faction==='hero:'+role)?
    ' '+choice('Declare war',id,'declareWar',opts)+' '+choice('Offer a truce',id,'offerTruce',opts):'')))+nomadCapturePanel(t);
}
function hubResidentChoices(n,p,scope){
 const offers=hubQuestOffers(s,p,n);if(!offers.length)return '';
 const page=Math.min(Math.max(0,scope.hubPage??0),Math.ceil(offers.length/7)-1),first=page*7;
 return '<h3>Ashen Hub requests</h3>'+
  offers.slice(first,first+7).map(q=>'<div class="row"><span>'+esc(q.title)+'<small>'+esc(q.brief)+'</small></span>'+button('Discuss quest',{act:'hubOffer',id:n.id,quest:q.id})+'</div>').join('')+
  (page>0?button('Previous requests',{act:'hubPage',page:page-1}):'')+
  (first+7<offers.length?button('More requests',{act:'hubPage',page:page+1}):'')+'<hr>';
}
function childCarePanel(p,n,summary=false){
 const care=childcareOptions(s,p,n);
 if(!care)return '';
 const percent=v=>Math.max(0,Math.min(100,Math.round(Number(v)||0)));
 const health='<p class="dim">Food '+percent(care.food)+'% · Water '+percent(care.water)+'%'+
  (care.status?' · '+esc(care.status):'')+(care.suppliedBy?' · Supplies: '+esc(care.suppliedBy):'')+'</p>';
 if(summary)return health;
 const sitter=care.sitter??null;
 const selection=care.follow==='father'?'father':'mother';
 return '<section aria-label="Childcare"><h3>Childcare</h3>'+health+
  '<p>After school: follow '+selection+(sitter?' when the babysitter is off duty.':'.')+'</p>'+
  (sitter?'<p>Babysitter: '+esc(sitter)+'.</p>':'')+
  '<div class="replyChoices">'+
  (care.father?choice('Go see your father',n.id,'childFollow',{parent:'father'}):'')+
  (care.mother?choice('Go see your mother',n.id,'childFollow',{parent:'mother'}):'')+
  (sitter&&care.mayCancel!==false?choice('Cancel babysitting',n.id,'cancelBabysitting'):'')+'</div>'+
  '<p class="dim">Keep food and water in your pack for your child. Going without either for too long puts their health at risk.</p></section>';
}
function sitterMenu(n,p,info){
 if(!info?.children?.length)return '<p>You don’t have a child who can be cared for by this resident.</p>'+button('Back to conversation',{act:'talkPage',kind:''});
 const trusted=info.favor>=info.required,enough=(p.pack?.gold??0)>=info.cost,available=info.available!==false;
 return '<h3>Arrange babysitting</h3><p>'+esc(n.name)+' can walk your child to school, return to work during class, and take them back home after school. If there is no school, they care for your child at home instead. They stay until nightfall.</p>'+
  '<p>Cost: <b>'+esc(info.cost)+' gold per day</b>, paid when the child is picked up. You can cancel future care by talking to your child.</p>'+
  (!trusted?'<p class="dim">Needs '+esc(info.required)+' favor. Current favor: '+esc(info.favor)+'. Gifts and quests build favor.</p>':
   !enough?'<p class="dim">Keep at least '+esc(info.cost)+' gold in your pack to hire.</p>':
   !available?'<p class="dim">This resident isn’t available to take on childcare right now.</p>':'')+
  '<div class="replyChoices">'+info.children.map(c=>
    c.active?'<span class="dim">'+esc(c.name)+': care already arranged</span>':
    trusted&&enough&&available?choice('Hire for '+c.name,n.id,'babysit',{child:c.id}):
    '<button disabled type="button">'+esc('Hire for '+c.name)+'</button>').join(' ')+'</div>'+
  '<p>'+button('Back to conversation',{act:'talkPage',kind:''})+'</p>';
}
function residentTalents(n){
 const entries=Object.entries(naturalTalents(n)).sort(([,a],[,b])=>b-a);
 return entries.length?'<details class="resident-talents"><summary>Natural talents</summary><p class="dim">'+
  entries.map(([k,value])=>esc((STATS[k]?.[0]??k)+' '+(value>0?'+':'')+value+'%')).join(' · ')+'</p></details>':'';
}
function questPanelRow(q,p){
 const view=npcQuestDetails(s,p,q);
 const questPick=(label,choice)=>button(label,{act:'npcQuest',id:q.id,choice});
 const action=q.state==='offered'?questPick(view.service?'Accept service':'Accept quest','accept'):
  q.state==='active'&&view.ready?questPick(view.service?'Pay and complete':'Turn in quest','finish'):'';
 const serviceControls=q.state==='active'&&view.service?[
  view.servicePrepare?questPick('Prepare service here','prepare'):'',
  view.serviceReplan?questPick('Ask for a new worksite','replan'):'',
  view.near?questPick('Cancel service','cancel'):''
 ].filter(Boolean):[];
 return '<div class="row"><span>'+esc(q.name)+'<small>'+esc([q.description,view.stage,view.why,view.handoff].filter(Boolean).join(' '))+'</small></span>'+
  ([action,...serviceControls].filter(Boolean).join(' ')||esc(q.state==='active'?'In progress':display(q.state)))+
  (view.service&&q.state==='active'&&q.service.readyAt>s.time?'<i hidden data-ready-service="'+q.service.readyAt+'"></i>':'')+'</div>';
}
function questJournalEntry(p,q,id){
 const view=npcQuestDetails(s,p,q),actions=[];
 const active=q.state==='active',offered=q.state==='offered';
 const pending=active||offered;
 if(pending&&q.person!=null&&!view.waiting){
  if(offered&&view.near)actions.push(rpgButton(view.service?'Accept service':'Accept quest','npcQuest',{id,choice:'accept'},true));
  if(active&&view.dispatch&&view.near)actions.push(rpgButton('Deliver dispatch','npcQuest',{id,choice:'dispatch'},true));
  if(active&&view.ready&&view.near)actions.push(rpgButton(view.service?'Pay and complete':'Turn in quest','npcQuest',{id,choice:'finish'},true));
  if(active&&view.servicePrepare)actions.push(rpgButton('Prepare service here','npcQuest',{id,choice:'prepare'},true));
  if(active&&view.serviceReplan)actions.push(rpgButton('Ask for a new worksite','npcQuest',{id,choice:'replan'},true));
  if(active&&view.target)actions.push(rpgButton(view.service?'Go to worksite':'Go to objective','goto',{x:view.target.x,y:view.target.y},true));
  if(active&&view.service&&view.near)actions.push(rpgButton('Cancel service','npcQuest',{id,choice:'cancel'},true));
  if(view.visit&&!view.near)actions.push(rpgButton(view.dispatch?'Find recipient':'Find quest giver','goto',view.visit,!view.target));
 }else if(s.directed&&pending&&q.site&&view.visit&&!view.waiting)actions.push(rpgButton('Find original settlement','goto',view.visit,true));
 else if(!s.directed&&active&&view.target)actions.push(rpgButton('Go to objective','goto',view.target,true));
 const status=view.waiting?'Awaiting successor':active&&view.ready?'Ready to turn in':display(q.state);
 const desc=[q.description,view.stage,view.why,view.handoff,view.waiting?'The original settlement has not appointed a successor yet.':null]
  .filter((v,i,a)=>v&&a.indexOf(v)===i).join(' ');
 return {id,icon:'journal',name:q.name,label:status,desc,
  info:view.giver?[['Quest giver',view.giver],...(view.dispatch&&view.contactName?[['Recipient',view.contactName]]:[])]:[],actions};
}
const requisitionStage={
 delivering:'Advisor carrying the request to the forge',returning:'Advisor returning with the smith’s quote',
 waiting:'Awaiting materials or an available blacksmith',collecting:'Smith hauling materials from the storehouse',
 working:'Blacksmith forging the order',refunding:'Waiting to recover salvaged supplies',depositing:'Smith delivering goods to the storehouse',done:'Delivered to the town storehouse',cancelled:'Cancelled'
};
function requisitionQuoteLine(q,empty='Choose an item to see the total.'){
 return !q.ok?q.message:!q.total?empty:
  'Delivers: '+describeRequisitionBag(q.goods)+'. Materials: '+describeRequisitionBag(q.requirements)+
  '. Forge time: about '+describeRequisitionTime(s,q.seconds)+' of work, plus travel and rest.';
}
function requisitionForge(n){
 return s.buildings[n?.job]?.type==='smith'?s.buildings[n.job]:
  Object.values(s.buildings).find(b=>n&&b.flag===n.flag&&b.hp>0&&b.type==='smith');
}
function requisitionPartLine(part,selected=false){
 const inputs=selected?part.inputs:Object.fromEntries(Object.entries(part.inputs).map(([k,v])=>[k,v*part.count]));
 return (part.count>1?part.count+' × ':'')+part.name+': '+describeRequisitionBag(inputs);
}
function requisitionPartTotals(q){
 if(!q?.ok||!Object.keys(q.parts??{}).length)return '';
 return '<h4>Components for this order</h4><ul>'+Object.entries(q.parts).map(([k,parts])=>
  '<li><b>'+esc(display(k))+'</b><small>'+esc(parts.map(x=>requisitionPartLine(x,true)).join(' · '))+'</small></li>').join('')+'</ul>';
}
function requisitionPanel(n,p){
 if(!canOpenRequisition(s,p,n))return '<p>Your ruler must speak to the town’s advisor or blacksmith to place a requisition.</p>';
 const town=s.buildings[n.flag],{active,latest}=commissionSummary(s,town);
 const status=o=>'<p><b>'+esc(requisitionStage[o.status]??'Order placed')+'</b></p><p>'+esc('Order: '+describeRequisitionBag(o.goods)+
  (o.status==='delivering'?'':'. Required materials: '+describeRequisitionBag(o.requirements)))+'.</p>'+
  (o.status==='waiting'&&Object.keys(o.missing??{}).length?'<p>'+esc('Still needed: '+describeRequisitionBag(o.missing))+'.</p>':'')+
  (o.status==='working'?'<progress max="100" value="'+Math.floor(100*o.progress/Math.max(1,o.seconds))+'" aria-label="Forge progress"></progress>':'')+
  (o.status==='depositing'?'<p>'+esc('Still to deliver: '+describeRequisitionBag(o.output))+'. The smith may need more room in the storehouse.</p>':'')+
  (o.reason?'<p>'+esc(o.reason)+'</p>':'')+(o.parts&&o.status!=='delivering'?requisitionPartTotals({ok:true,parts:o.parts}):'');
 if(active)return status(active)+'<p>Check back here for progress and the advisor’s morning report.</p>';
 const draft=dialogContext.armsDraft??{},q=quoteRealmRequisition(s,draft,requisitionForge(n)),groups=new Map();
 for(const recipe of realmRequisitionCatalog(s)){if(!groups.has(recipe.category))groups.set(recipe.category,[]);groups.get(recipe.category).push(recipe);}
 const options=[...groups].map(([group,recipes])=>'<details data-arms-group="'+esc(group)+'"'+
  ((dialogContext.armsGroups??['Melee']).includes(group)?' open':'')+'><summary>'+esc(group)+'</summary>'+
  recipes.map(({item})=>{const rec=realmRequisitionRecipe(s,item);return '<label class="rule-field"><span><b>'+esc(rec.name)+
   (rec.count>1?' · '+rec.count+' per batch':'')+'</b><small>'+esc(s.freePlay===true?'No ingredients (Free Play)':describeRequisitionBag(rec.inputs))+'</small>'+
   (s.freePlay!==true&&rec.parts?.length?'<small>'+esc(rec.parts.map(x=>requisitionPartLine(x)).join(' · '))+'</small>':'')+'</span>'+
   '<input type="number" name="'+esc(item)+'" min="0" max="'+REQUISITION_ITEM_LIMIT+'" step="1" inputmode="numeric" value="'+(draft[item]??0)+'" aria-label="'+esc(rec.name)+' quantity"></label>';}).join('')+'</details>').join('');
 return (latest?'<details><summary>Previous requisition</summary>'+status(latest)+'</details>':'')+
  (s.freePlay===true?'<p>Your town can commission batches without ingredients in Free Play. Forge time and storage limits still apply.':'<p>Use your town’s supplies to commission arms, armor, tools, or smithwork. Quantities are batches; missing materials hold the order until your storehouse is ready.')+
  (n.advisor?' Your advisor takes the request to the blacksmith on foot.':'')+'</p>'+
  '<form id="armsRequisitionForm">'+options+'<p id="armsQuote" aria-live="polite">'+esc(requisitionQuoteLine(q))+'</p><div id="armsPartTotals">'+requisitionPartTotals(q)+'</div>'+
  '<button class="primary" type="submit"'+(q.ok&&q.total?'':' disabled')+'>Finalize requisition</button></form>';
}
function refreshRequisitionPanel(){
 const pane=dialogContext;
 if(pane?.which!=='requisition')return;
 const {active:o,latest}=commissionSummary(s,s.buildings[s.people[pane.context]?.flag]);
 const status=JSON.stringify(o?[o.id,o.status,o.missing,o.output]:[null,latest?.id]);
 if(status!==pane.armsStatus){pane.armsStatus=status;if(!pane.armsBusy)body();return;}
 const bar=$('body').querySelector('progress[aria-label="Forge progress"]');
 if(bar&&o?.status==='working')bar.value=Math.floor(100*o.progress/Math.max(1,o.seconds));
}
function readRequisitionDraft(form){
 return Object.fromEntries([...form.elements].filter(el=>el.name&&el.validity.valid&&el.value!=='').map(el=>[el.name,Number(el.value)]));
}
$('body').addEventListener('input',e=>{
 const form=e.target.form,here=dialogContext;if(form?.id!=='armsRequisitionForm'||here?.which!=='requisition')return;
 here.armsDraft=readRequisitionDraft(form);
 const q=quoteRealmRequisition(s,here.armsDraft,requisitionForge(s.people[here.context])),valid=form.checkValidity();
 $('armsQuote').textContent=valid?requisitionQuoteLine(q):'Choose a whole number from 0 to '+REQUISITION_ITEM_LIMIT+' for each item.';
 $('armsPartTotals').innerHTML=valid?requisitionPartTotals(q):'';
 form.querySelector('[type=submit]').disabled=!valid||!q.ok||!q.total;
});
$('body').addEventListener('toggle',e=>{
 if(e.target.hasAttribute?.('data-craft-shopping')&&dialogContext?.which==='crafting'&&e.target.isConnected)dialogContext.craftShoppingOpen=e.target.open;
 if(dialogContext?.which==='requisition'&&e.target.dataset.armsGroup&&e.target.isConnected)
  dialogContext.armsGroups=[...$('body').querySelectorAll('[data-arms-group][open]')].map(el=>el.dataset.armsGroup);
},true);
$('body').addEventListener('submit',async e=>{
 const form=e.target,here=dialogContext;if(form.id!=='armsRequisitionForm'||here?.which!=='requisition')return;
 e.preventDefault();if(here.armsBusy||!form.checkValidity())return;
 const submit=form.querySelector('[type=submit]');here.armsBusy=true;submit.disabled=true;
 try{
  if(await action({action:'armsRequisition',id:here.context,order:readRequisitionDraft(form)})&&here===dialogContext){
   here.armsDraft={};body();
  }
 }finally{here.armsBusy=false;if(submit.isConnected)submit.disabled=false;}
});
function settlementWatchPanel(n,p){
 const back=button('Back to settlement management',{act:'talkPage',kind:'settlementManagement'});
 if(!canManageCivicTown(s,p,n))return back;
 const data=dialogContext.settlementWatch;
 if(!data)return '<p>Ask the advisor to review the watch.</p>'+back;
 const slot=(key,label,helper)=>'<label class="rule-field"><span><b>'+label+'</b><small>'+helper+'</small></span><select name="'+key+'">'+
  '<option value="">Unassigned</option>'+data.choices.map(c=>'<option value="'+esc(c.id)+'"'+(c.id===data[key]?' selected':'')+'>'+esc(c.name)+' ('+c.size+')</option>').join('')+'</select></label>';
 return '<h3>Settlement watch</h3><p>Assign separate captains. Gate guards hold the entrances; patrols only walk the town interior.</p>'+
  (!data.gates?'<p class="dim">This settlement has no gate posts yet.</p>':'')+
  '<form id="settlementWatchForm">'+slot('guard','Gate Guard captain','Splits their regiment among the town gates.')+
  slot('patrol','Patrol captain','Keeps their regiment on rounds inside the settlement.')+
  '<button class="primary" type="submit">Save watch assignments</button></form><p>'+back+'</p>';
}
$('body').addEventListener('submit',async e=>{
 const form=e.target,here=dialogContext;
 if(form.id!=='settlementWatchForm'||here?.page!=='settlementWatch')return;
 e.preventDefault();if(here.watchBusy)return;here.watchBusy=true;
 const submit=form.querySelector('button[type=submit]');submit.disabled=true;
 try{
  const data=new FormData(form);
  const r=await warAction({action:'settlementDefenseSave',id:here.context,watch:{guard:data.get('guard')||null,patrol:data.get('patrol')||null}});
  if(r.ok&&r.settlementDefense&&dialogContext===here){here.settlementWatch=r.settlementDefense;body();}
 }finally{here.watchBusy=false;if(submit.isConnected)submit.disabled=false;}
});
function workplaceStaffLabel(q){
 return q?q.staff+' / '+q.limit+' employed · '+(q.vacancies?q.vacancies+' vacant':q.staff>q.limit?'Full (existing staff retained)':'Full'):'Staffing unavailable';
}
function workplaceStaffBadge(q){
 return '<span class="workplace-staff'+(q?.vacancies?' workplace-vacant':'')+'">'+esc(workplaceStaffLabel(q))+'</span>';
}
function workplaceLocation(b){return '('+Math.floor(b.x)+', '+Math.floor(b.y)+')';}
function workplaceTitle(b){return display(b.type)+' '+workplaceLocation(b);}
function workplaceRow(b,label,q,action=''){
 return '<div class="row workplace-row"><span>'+esc(label)+'<small>'+esc(label===display(b.type)?workplaceLocation(b):workplaceTitle(b))+'</small></span>'+workplaceStaffBadge(q)+action+'</div>';
}
function workplaceButton(label,data,available,highlight=false){
 return '<button type="button"'+(highlight?' class="primary"':'')+(available?'':' disabled')+' '+
  Object.entries(data).map(([key,val])=>'data-'+key+'="'+esc(val)+'"').join(' ')+'>'+esc(label)+'</button>';
}
function townJobButtons(rows,id){
 return rows.map(o=>{const b=s.buildings[o.workplace],a={act:'townWork',mode:'join',id,job:o.job,...(o.workplace?{workplace:o.workplace}:{})};
  if(!b)return workplaceButton(o.label,a,o.available);
  const managed=o.route==='proprietor'&&o.staffing?.vacancies?
   '<span class="workplace-apply">Ask the proprietor about this opening.</span>':o.route==='private'?
   '<span class="workplace-apply">Privately managed</span>':'';
  return workplaceRow(b,o.label,o.staffing,managed||workplaceButton(o.available?'Take this job':
   o.staffing&&o.staffing.vacancies===0?'Full':'Unavailable',a,o.available,o.available&&!!o.staffing?.vacancies));
 }).join('');
}
function settlementStaffingPanel(n,f){
 const staff=Object.values(s.people??{}).filter(a=>a.flag===f.id&&a.hp>0&&a.settled&&(a.home||a.partySettler)&&
   a!==n&&!a.advisor&&!a.royalAdvisor&&!a.child&&!a.leader&&!a.party&&!a.unit&&!a.watch&&!a.royalRegiment&&
   !a.musterDuty&&!a.musterPostalRole&&!a.postalDuty&&!s.buildings[a.job]?.claimedBy)
  .sort((a,b)=>a.name.localeCompare(b.name));
 const places=buildingsOf(s,null,f.id).filter(b=>Object.hasOwn(JOBS,b.type))
  .map(b=>({b,id:b.id,q:workplaceStaffing(s,b)}))
  .sort((a,b)=>Number(!!b.q?.vacancies)-Number(!!a.q?.vacancies)||display(a.b.type).localeCompare(display(b.b.type))||a.id.localeCompare(b.id));
 const openings=places.filter(({b,q})=>!b.claimedBy&&q?.vacancies>0);
 const opts=(rows,label)=>rows.map(o=>'<option value="'+esc(o.id)+'">'+esc(label(o))+'</option>').join('');
 return '<details><summary>Staffing orders</summary><p>Ask your advisor to speak to a resident and assign them to a workplace.</p>'+
  (places.length?'<div class="workplace-list">'+places.map(({b,q})=>workplaceRow(b,display(b.type),q)).join('')+'</div>':'<p>No workplaces have been built yet.</p>')+
  (staff.length&&openings.length?'<form id="settlementStaffingForm"><label>Resident <select name="person" required><option value="">Choose a resident</option>'+
   opts(staff,o=>o.name)+'</select></label><label>Workplace <select name="workplace" required><option value="">Choose a workplace</option>'+
   opts(openings,o=>workplaceTitle(o.b)+' · '+workplaceStaffLabel(o.q))+'</select></label><button type="submit">Give staffing order</button></form>':
   '<p>No available residents or open workplaces at the moment.</p>')+'</details>';
}
$('body').addEventListener('submit',async e=>{
 const form=e.target,pane=dialogContext;
 if(form.id!=='settlementStaffingForm'||pane?.page!=='settlementManagement')return;
 e.preventDefault();if(pane.staffingBusy||!form.checkValidity())return;
 const data=new FormData(form),submit=form.querySelector('button');pane.staffingBusy=true;submit.disabled=true;
 try{await action({action:'settlementStaffing',id:pane.context,person:data.get('person'),workplace:data.get('workplace')});}
 finally{pane.staffingBusy=false;if(submit.isConnected)submit.disabled=false;}
});
function settlementManagement(n,p){
 const back=button('Back to conversation',{act:'talkPage',kind:''});
 if(!canManageCivicTown(s,p,n))return '<p>Only the acting ruler can manage this town while visiting it.</p>'+back;
 const f=s.buildings[n.flag],policy=civicTownPolicy(f),total=civicTaxBalance(s,p,f);
 return '<h3>Settlement management</h3><p>Manage '+esc(f.factionName??'this town')+' from your advisor. These rates are local to this settlement.</p>'+
  '<p class="dim">Private properties are assessed each day. Their owners settle the balance at this town’s bank. Unpaid taxes carry over; the town does not confiscate property.</p>'+
  (total?'<p>Your unpaid property taxes here: '+total+' gold.</p>':'')+
 (warControls()?.watch?'<p>'+button('Manage settlement watch',{act:'settlementWatch',id:n.id})+'</p>':'')+
  settlementStaffingPanel(n,f)+
  '<form id="settlementPolicyForm">'+Object.entries(CIVIC_POLICY_FIELDS).map(([k,d])=>
   '<label class="rule-field"><span><b>'+d.label+'</b><small>'+d.unit+' · 0–'+d.max+'</small></span>'+
   '<input type="number" name="'+k+'" value="'+policy[k]+'" inputmode="numeric" min="0" max="'+d.max+'" step="1" required aria-label="'+d.label+'"></label>'
  ).join('')+'<button class="primary" type="submit">Save settlement policies</button></form><p>'+back+'</p>';
}
$('body').addEventListener('submit',async e=>{
 const form=e.target,pane=dialogContext;
 if(form.id!=='settlementPolicyForm'||pane?.page!=='settlementManagement')return;
 e.preventDefault();if(pane.settlementBusy||!form.checkValidity())return;
 const submit=form.querySelector('[type=submit]');
 const policy=Object.fromEntries([...new FormData(form)].map(([k,value])=>[k,Number(value)]));
 pane.settlementBusy=true;submit.disabled=true;
 try{await action({action:'settlementPolicy',id:pane.context,policy});}
 finally{pane.settlementBusy=false;if(submit.isConnected)submit.disabled=false;}
});
function audienceCard(kind,title,content,actions=''){
 return '<section class="audience-card" aria-label="'+esc(title)+'"><span class="audience-kicker">'+esc(kind)+'</span><h3>'+esc(title)+'</h3>'+content+
  (actions?'<div class="replyChoices audience-actions">'+actions+'</div>':'')+'</section>';
}
function reportSections(c){
 return c.sections?.length?'<dl class="audience-report">'+c.sections.map(q=>'<div><dt>'+esc(q.label)+'</dt><dd>'+esc(q.text)+'</dd></div>').join('')+'</dl>':'<p>'+esc(c.text??'')+'</p>';
}
function townWorkPanel(p){
 const w=realmTownWorkView(s,p);
 if(!w)return '';
 const clock=h=>String(h).padStart(2,'0')+':00';
 return audienceCard('Daily work',w.label+' · '+w.town,
  '<p><strong>'+esc(w.shift.open?'On shift':'Off duty')+'</strong> · '+clock(w.shift.start)+'–'+clock(w.shift.end)+'</p>'+
  (w.task?'<p>'+esc(w.task.detail??w.task.label)+'</p>':w.shift.open?'<p>Ask a resident what needs doing, or check back for more work.</p>':'<p>Check the shift hours for when work opens again.</p>')+
  (w.cargo?'<p>Work cargo: '+w.cargo+' · Deliver it to your town storage.</p>':''),
  button('Leave this job',{act:'townWork',mode:'leave'}));
}
function townResidentWork(n,p){
 const w=realmTownWorkView(s,p);
 const businesses=realmBusinessJobOffers(s,p,n);
 const jobs=realmTownJobOptions(s,p,n,true);
 if(dialogContext.page==='businessJobs'){
  const options=businesses.map(r=>'<div class="row"><span>'+esc(r.label)+'<small>'+esc(r.job)+' · '+r.staff+' / '+r.limit+' employed · '+r.vacancies+' vacant · Favor '+r.favor+' / '+r.required+(r.working?' · You already work here':'')+'</small></span>'+
   button('Apply as '+r.job,{act:'townWork',mode:'businessJoin',id:n.id,workplace:r.workplace})+'</div>').join('');
  return audienceCard('Proprietor','Ask for a job',options||'<p>They are no longer hiring for this workplace.</p>',
   button('Back to conversation',{act:'talkPage',kind:''}));
 }
 if(dialogContext.page==='townWorker'){
  return audienceCard('Daily work','Take a settlement job',
   '<p>Open jobs are highlighted. You can take settlement-run jobs here; apply to the proprietor for other openings. When you’re on shift, the green arrow shows your next task or delivery.</p>',
   townJobButtons(jobs,n.id)+
   ' '+button('Back to conversation',{act:'talkPage',kind:''}));
 }
 return (businesses.length?button('Ask for a job',{act:'talkPage',kind:'businessJobs'})+' ':'')+(jobs.length?button('Ask for work for myself',{act:'talkPage',kind:'townWorker'})+' ':'')+
   (w?.flag===n.flag&&n.settled?button('What needs doing on my shift?',{act:'townWork',mode:'ask',id:n.id})+' ':'')+
   (w?.job==='school'&&n.child&&p.inside===w.workplace&&n.inside===w.workplace?
    button('Teach today’s lesson',{act:'townWork',mode:'teach',id:n.id})+' ':'');
}
function townWorkBuilding(p,b){
 const w=realmTownWorkView(s,p);
 if(!w||w.flag!==b.flag)return '';
 if(w.logs>0&&b.type==='store')
  return '<section aria-label="Work delivery"><p>Drop off all '+w.logs+' carried logs, including any personal logs, plus other supplies credited to this shift. Anything that doesn’t fit stays with you.</p>'+ 
   button('Drop off resources',{act:'townWork',mode:'dropOffResources',id:b.id})+'</section>';
 if(w.cargo&&['store','bank'].includes(b.type))
  return '<section aria-label="Work delivery"><p>Deliver the supplies picked up for this shift from your carried inventories.</p>'+
   button('Deliver work cargo',{act:'townWork',mode:'deliver',id:b.id})+'</section>';
 if(w.job==='planter'&&w.workplace===b.id)
  return '<section aria-label="Planting supplies"><h3>Planting supplies</h3>'+
   (w.seedReason?'<p>'+esc(w.seedReason)+'</p>':'<p>Collect one tree seed, plant it, then return for another.</p>'+button('Collect tree seed',{act:'townWork',mode:'seed',id:b.id}))+'</section>';
 return '';
}

function residentScheduleMenu(n,p){
 return mode==='solo'?residentScheduleView(s,p,n):n.residentScheduleMenu;
}
function residentSchedulePanel(n,p,view=residentScheduleMenu(n,p)){
 const back=button('Back to conversation',{act:'talkPage',kind:''});
 if(!view?.rows?.length)return '<p>No workers are available to schedule from here.</p>'+back;
 const pane=dialogContext,row=view.rows.find(r=>r.id===pane.schedulePerson)??view.rows[0];
 const hours=pane.scheduleDraft?.person===row.id?pane.scheduleDraft.hours:row.hours;
 const field=(k,label)=>'<label class="rule-field"><span>'+label+'</span><input type="number" name="'+k+'" value="'+esc(hours[k])+
  '" min="0" max="23" step="1" inputmode="numeric" required aria-label="'+label+'"></label>';
 return '<h3>Daily schedule</h3><p>Set the hour each part of the day starts. Use the realm clock (0–23). A phase ends when the next begins. Emergencies and essential deliveries can interrupt the schedule.</p>'+
  (view.rows.length>1?'<label class="rule-field"><span>Worker</span><select id="residentSchedulePerson">'+view.rows.map(r=>
   '<option value="'+esc(r.id)+'"'+(r.id===row.id?' selected':'')+'>'+esc(r.name+' · '+r.job)+'</option>').join('')+'</select></label>':
   '<p>'+esc(row.name+' · '+row.job)+'</p>')+
  '<form id="residentScheduleForm" data-person="'+esc(row.id)+'">'+field('sleep','Start sleeping')+field('work','Start work')+
  field('relax','Start relaxing')+'<button class="primary" type="submit">Save daily schedule</button></form><p>'+back+'</p>';
}
$('body').addEventListener('change',e=>{
 const pane=dialogContext;
 if(e.target.id!=='residentSchedulePerson'||pane?.page!=='residentSchedule')return;
 pane.schedulePerson=e.target.value;delete pane.scheduleDraft;body();
});
$('body').addEventListener('input',e=>{
 const form=e.target.form,pane=dialogContext;
 if(form?.id!=='residentScheduleForm'||pane?.page!=='residentSchedule')return;
 pane.scheduleDraft={person:form.dataset.person,hours:Object.fromEntries(new FormData(form))};
});
$('body').addEventListener('keydown',e=>{
 if(e.key==='Enter'&&e.target.form?.id==='residentScheduleForm'){e.preventDefault();e.stopPropagation();e.target.blur();}
});
$('body').addEventListener('submit',async e=>{
 const form=e.target,pane=dialogContext;
 if(form.id!=='residentScheduleForm'||pane?.page!=='residentSchedule')return;
 e.preventDefault();if(pane.scheduleBusy||!form.checkValidity())return;
 const submit=form.querySelector('[type=submit]');
 const hours=Object.fromEntries([...new FormData(form)].map(([k,v])=>[k,Number(v)]));
 pane.scheduleBusy=true;submit.disabled=true;
 try{
  if(await action({action:'residentSchedule',id:pane.context,person:form.dataset.person,hours}))delete pane.scheduleDraft;
 }finally{pane.scheduleBusy=false;if(submit.isConnected)submit.disabled=false;}
});

function civicHomeAdvisorPanel(n,p){
 const result=realmCivicHomeAdvice(s,p,n);
 if(!result)return '';
 const description=result.built?'You have already received your starter home claim.':
  result.site?'Your starter site is recorded. Clear it, deliver its materials, and finish the labor to receive the deed.':
  'The advisor sets aside a residential area for settlers. Place at least half your Tent inside it. Supply the usual materials and labor, and the finished home will be yours.';
 const ask=result.built||result.site?'':button(result.permitted?'Show residential area':'Request a starter home plot',{act:'advisorHome',id:n.id});
 return audienceCard('Residential planning','A first home','<p>'+esc(description)+'</p>',ask);
}
function advisorGuideAvailable(n){
 return !!(mode&&n?.advisor&&n.settled&&!n.paused&&!n.child&&n.hp>0&&s.buildings[n.flag]?.type==='flag'&&s.buildings[n.flag]?.hp>0);
}
function advisorGuidePane(n,p){
 const back=button('Back to conversation',{act:'talkPage',kind:''});
 if(!advisorGuideAvailable(n))return '<p>No advisor is available to guide you right now.</p>'+back;
 const steward=canManageCivicTown(s,p,n),working=realmTownWorkView(s,p)?.flag===n.flag;
 const warfare=dialogContext.page==='warAdvisorGuide',lessons=warfare?warAdvisorWalkthrough():advisorWalkthrough({steward,working});
 const step=Math.max(0,Math.min(lessons.length-1,Number(dialogContext.guideStep)||0));
 const lesson=lessons[step],home=lesson.link==='home'?realmCivicHomeAdvice(s,p,n):null;
 const next=[
  lesson.link==='build'?button('Open Build',{act:'advisorGuideBuild'}):'',
  lesson.link==='report'?choice('Give me a town report',n.id,'royalCounsel'):'',
  lesson.link==='jobs'&&realmTownJobOptions(s,p,n).length?button('Ask for work for myself',{act:'talkPage',kind:'townWorker'}):'',
  lesson.link==='nextTask'?button('What needs doing on my shift?',{act:'townWork',mode:'ask',id:n.id}):'',
  home&&!home.built&&!home.site?button(home.permitted?'Show residential area':'Request a starter home plot',{act:'advisorHome',id:n.id}):'',
  step>0?button('Previous',{act:'advisorGuideStep',step:step-1}):'',
  step<lessons.length-1?button('Next',{act:'advisorGuideStep',step:step+1}):'',
  step===lessons.length-1?button('Finish walkthrough',{act:'talkPage',kind:''}):back
 ].filter(Boolean).join(' ');
 return audienceCard('Advisor walkthrough · '+(step+1)+' of '+lessons.length,lesson.title,
  '<blockquote class="rpg-voice">'+esc(lesson.say)+'</blockquote><p>'+esc(lesson.how)+'</p>',next);
}
// A conversational board keeps actions in named, responsive groups. These
// wrappers have no action logic: existing reply buttons still use the same
// permissions, speech, draft preservation and authority handlers.
function interactionGroup(title,content,kind=''){
 if(!content.trim())return '';
 return '<section class="interaction-group'+(kind?' interaction-'+kind:'')+'" aria-label="'+esc(title)+'"><h3>'+esc(title)+'</h3><div class="interaction-actions">'+content+'</div></section>';
}
function interactionBoard(...groups){return '<div class="interaction-board">'+groups.join('')+'</div>';}
function localResident(n,qs,p){
 if(!n)return '<p>This resident has moved on.</p>';
 const town=s.buildings[n.flag],work=s.buildings[n.job],mission=s.director?.messengers?.[n.messenger];
 const scope=dialogContext;
 const sitter=n.child?null:babysitterOptions(s,p,n);
 if(scope.page==='settlementRoster'&&n.advisor){
  const fid=(typeof n.advisor==='string'?s.buildings[n.advisor]?.id:null)??(n.flag&&s.buildings[n.flag]?.id)??work?.flag??s.buildings[n.home]?.flag;
  const rows=fid?settlementLedgerView(s,fid):[];
  return '<h3>Settlement information</h3><p class="dim">Status reflects what has been reported to the settlement.</p><div class="settlement-roster-scroll"><table class="settlement-roster"><thead><tr><th scope="col">Character</th><th scope="col">Status</th><th scope="col">Last seen at</th><th scope="col">Home</th></tr></thead><tbody>'+rows.map(row=>'<tr><th scope="row">'+esc(row.name)+'</th><td>'+esc(row.status)+'</td><td>'+esc(row.lastSettlement)+'</td><td>'+esc(row.homeSettlement)+'</td></tr>').join('')+'</tbody></table></div>'+(rows.length?'':'<p class="dim">No reports yet.</p>')+button('Back to conversation',{act:'talkPage',kind:''});
 }
 if(scope.page==='advisorGuide'||scope.page==='warAdvisorGuide')return advisorGuidePane(n,p);
 if(['townWorker','businessJobs'].includes(scope.page))return townResidentWork(n,p);
 if(scope.page==='babysitting')return sitterMenu(n,p,sitter);
 if(scope.page==='settlementManagement')return settlementManagement(n,p);
 if(scope.page==='settlementWatch')return settlementWatchPanel(n,p);
 if(scope.page==='buildingResearch')return universityResearchPane(n);
 if(scope.page==='magicLessons')return magicLessonPane(n);
 if(scope.page==='tavernRooms'){
  const inn=s.buildings[n.job],view=realmTavernRoomView(s,p,inn),back=button('Back to conversation',{act:'talkPage',kind:''});
  if(!view)return '<p>Speak to a worker inside the tavern.</p>'+back;
  if(view.own)return '<h3>Your upstairs room</h3><p>Room '+esc(String(view.rooms.find(r=>r.id===view.own.room)?.number??''))+' · '+view.own.nights+' nights booked · '+view.own.paid+' gold paid.</p><p>Use your room’s chest for delivered food, water and gift; the furnishings are for use only.</p>'+back;
  const nights=Math.max(1,Math.min(7,scope.roomNights??1)),quote=view.quotes.find(q=>q.nights===nights);
  return '<h3>Rent a furnished room</h3><p>Every night includes one meal, water, a gift and room upkeep. The price reflects the actual provisions and staff labor.</p><div class="row">'+Array.from({length:7},(_,i)=>button(String(i+1)+' night'+(i?'s':''),{act:'roomDuration',nights:i+1})).join('')+'</div><p>'+nights+' night'+(nights===1?'':'s')+' · '+(quote?quote.cost+' gold':'Not enough provisions available')+'</p>'+view.rooms.map(r=>'<div class="row"><span>Room '+r.number+' · '+(r.available?'Available':'Reserved')+'</span>'+(r.available&&quote?button('Rent · '+quote.cost+'g',{act:'tavernRoomBook',id:inn.id,person:n.id,bed:r.id,nights,quote:quote.cost,signature:quote.signature}):'')+'</div>').join('')+back;
 }

 const schedule=residentScheduleMenu(n,p);
 if(scope.page==='residentSchedule')return residentSchedulePanel(n,p,schedule);
 const title=n.royalCrown||n.royalTitle?'King':n.royalDeputy?'Stand-in king':isCivicCaptain(n)?'Captain':null;
 const b=(s.royalRealms===1&&n.settled?'<p class="dim">Level '+civicRankLevel(n)+(title?' · '+esc(title):'')+'</p>':'')+
  '<blockquote class="rpg-voice">'+esc(n.persona?.voice??'Good to see you.')+'</blockquote>';
 const govern=town&&ownsProperty(s,p,town),jobAccess=canManageFactionJobs(s,p,town);
 const counsel=n.advisor&&govern?(scope.requestedTownReport??n.counsel):null;
 const favor=n.royalFavor?.offered&&n.royalFavor.role===p.role&&
  (s.settlementAudiences?town?.royalAudience?.person===n.id:n.royalFavor.expiry>s.time)?n.royalFavor:null;
 const back='';
 const career=[...heirCareerOptions(s,p,n)];
 const track=typeof n.career==='string'?(career.find(o=>o.job===n.career)?.label??JOBS[n.career]??display(n.career)):null;
 const careerHint=track?'<p class="dim">Pursuing '+esc(track)+'.</p>':n.child?'<p class="dim">No profession chosen yet.</p>':'';
 const careerButton=career.length?button('Discuss a profession',{act:'talkPage',kind:'heirCareer'}):'';
 if(scope.page==='heirCareer')return '<h3>Career guidance</h3>'+
  (career.length?'<p>Choose a profession offered by their birth settlement.</p><div class="replyChoices">'+
   career.map(o=>choice(o.label,n.id,'career',{job:o.job})).join(' ')+'</div>':
   '<p>No professions are available to discuss here.</p>')+
  '<p>'+button('Back to conversation',{act:'talkPage',kind:''})+'</p>';
 if(mission?.phase==='waiting')return audienceCard('Messenger request',mission.title,'<p>'+esc(mission.text)+'</p>',
  [choice('Accept the request',n.id,'accept'),choice('Ask for better terms',n.id,'negotiate'),choice('Decline politely',n.id,'decline')].join(' '))+back;
 if(mission?.phase==='returning')return '<p>I’m on my way home with your answer.</p>'+back;
 if(scope.page==='jobs'){
  if(!jobAccess)return '<p>This faction has not given you Jobs permission.</p>'+button('Back to conversation',{act:'talkPage',kind:''});
  const rows=buildingsOf(s,null,n.flag).filter(b=>Object.hasOwn(JOBS,b.type)&&(!b.claimedBy||canManagePropertyStaff(s,p,b)))
   .map(b=>({b,q:workplaceStaffing(s,b)})).sort((a,b)=>Number(!!b.q?.vacancies)-Number(!!a.q?.vacancies)||
    display(a.b.type).localeCompare(display(b.b.type))||a.b.id.localeCompare(b.b.id));
  return '<p>Choose a workplace. The resident walks there and carries out its normal duties.</p>'+
   '<div class="workplace-list">'+rows.map(({b,q})=>{
    const current=n.job===b.id,available=!!q?.vacancies||current,action=(label,job)=>workplaceButton(label,
     {act:'localReply',id:n.id,choice:'job',job,workplace:b.id},available,!!q?.vacancies&&!current);
    return workplaceRow(b,JOBS[b.type],q,action(current?'Already assigned':available?'Assign':q?'Full':'Unavailable',b.type)+(b.type==='store'?action('Assign as Planter','planter'):''));
   }).join('')+'</div>'+choice('Advisor',n.id,'job',{job:'advisor'})+' '+(town.marketZone?choice('Market stall vendor',n.id,'job',{job:'civicMerchant'}):'')+
   '<p>'+button('Back to conversation',{act:'talkPage',kind:''})+'</p>';
 }
 if(scope.page==='quests')return hubResidentChoices(n,p,scope)+(qs.map(q=>questPanelRow(q,p)).join('')||'<p>They have no work for you right now.</p>')+
  button('Back to conversation',{act:'talkPage',kind:''});
 if(scope.page==='give')return Object.keys(p.pack).filter(k=>COMMODITIES.includes(k)).map(k=>'<div class="row"><span>'+esc(display(k))+' · '+p.pack[k]+'</span>'+rpgQuantity('give',k,p.pack[k],'Give',{id:n.id})+'</div>').join('')+button('Back to conversation',{act:'talkPage',kind:''});
 if(scope.page==='gift'){
  if(residentGiftReadyAt(p,n)>s.time)return '<p>You already gave them a gift today. You can offer another tomorrow.</p>'+button('Back to conversation',{act:'talkPage',kind:''});
  const items=Object.keys(p.pack).filter(k=>Array.from(RESIDENT_GIFT_ITEMS).includes(k)&&p.pack[k]>0);
  return '<p>Give one item from your pack. Small gifts earn personal favor; completing their quests earns more.</p>'+
   (items.map(k=>'<div class="row"><span>'+esc(display(k))+' · '+p.pack[k]+'</span>'+button('Give one',{act:'residentGift',id:n.id,item:k})+'</div>').join('')||'<p>No suitable gifts in your pack.</p>')+
   button('Back to conversation',{act:'talkPage',kind:''});
 }
 if(n.child)return '<p>'+esc(n.name)+' is growing up with their family.'+
  (ageText(realmAge(s,n))?' Age: '+esc(ageText(realmAge(s,n)))+'.':'')+'</p>'+childCarePanel(p,n)+residentTalents(n)+careerHint+careerButton+back;
 const family=familyOptions(s,p,n),joinSpouse=family?.married&&familyEligibleBed(s,p);
 const household=family?'<div class="replyChoices"><small>'+esc((family.gender??'')+(family.married?' · Your spouse':family.partner?' · Married to '+family.partner:''))+'</small> '+
  (family.attracted?(family.courting?choice('Propose marriage',n.id,'propose'):choice('Begin courtship',n.id,'court')):'')+
  (joinSpouse?button('Join your spouse',{act:'sleep',mode:'family'}):family.married&&family.canAskChild!==false?choice('I’d like to try for a child',n.id,'tryChild'):'')+
  '</div>':'';
 const canAssign=(n.home||n.partySettler)&&n.settled&&!n.party&&!n.unit&&!n.leader&&!n.event&&!n.royalRegiment&&!n.royalDuty&&jobAccess&&(!work?.claimedBy||canManagePropertyStaff(s,p,work));
 const hires=claimedWorkplacesFor(s,p,n).map(place=>button('Hire for '+display(place.type),{act:'propertyStaff',mode:'hire',id:place.id,person:n.id,title:'Workplace at '+Math.floor(place.x)+', '+Math.floor(place.y)})).join(' ');
 const readiness=residentPartyReadiness(s,p,n);
 const trust=(schedule?.satisfaction?'<p class="dim">Satisfaction: '+esc(schedule.satisfaction)+'</p>':'<p class="dim">Personal favor: '+residentFavor(p,n)+' / 100. Complete their quests or offer gifts.</p>');
 const npcInvite=mode==='solo'?realmNpcInviteKind(s,p,n):n.npcInvite;
 const petitionInvite=npcInvite?button(npcInvite==='party'?'Ask to travel with the tribe':'Ask to join this faction',{act:'socialNpcOffer',id:n.id,kind:npcInvite}):'';
 const invite=n.party===p.role?button('Release from party',{act:'party',id:n.id}):
  n.party?'':readiness.ok?button('Invite to party',{act:'party',id:n.id}):
  '<button type="button" disabled>Invite to party</button><small>'+esc(readiness.reason??'They are not ready to leave.')+'</small>';
 
 const services={tavern:'See the tavern menu',smith:'Craft me something',market:'Let’s trade',bank:'Use the bank',store:'Open the storehouse',granary:'Open the granary',armory:'Open the armory',barracks:'See recruits',range:'See recruits',university:'See recruits',posthouse:'Discuss mail'};
 const civicActions=(n.advisor?button('Settlement information',{act:'talkPage',kind:'settlementRoster'}):'')+(n.advisor&&govern?choice('Give me a town report',n.id,'royalCounsel'):'')+
  (canManageCivicTown(s,p,n)?button('Settlement management',{act:'talkPage',kind:'settlementManagement'}):'');
 const report=counsel?audienceCard('Advisor report',scope.requestedTownReport?'Current town report':counsel.day!=null?'Morning town report':'Town advisor report','<details class="interaction-report"'+(scope.requestedTownReport?' open':'')+'><summary>Read the town report</summary>'+reportSections(counsel)+'</details>',civicActions):
  civicActions?audienceCard('Advisor','Settlement reports and policies','<p>Review town supplies, defenses, and what needs attention.</p>',civicActions):'';
 const petition=favor?.kind==='job'?audienceCard('Citizen request','A request for work','<p>'+esc(favor.why)+'</p>',
   button('Choose a job',{act:'talkPage',kind:'jobs'})+' '+choice('Not now',n.id,'royalFavorDecline')):
  favor?audienceCard('Citizen request','A petition for the crown','<p>'+esc(favor.why??'I could use your help.')+'</p>'+
   '<p class="audience-need"><strong>Requested</strong> '+esc(favor.qty+' '+display(favor.item))+'</p>'+
   (s.settlementAudiences?'<p class="dim">Approval uses the settlement’s available storehouse stock, not your pack.</p>':''),
   [choice('Tell me what you need',n.id,'royalFavor'),choice(s.settlementAudiences?'Grant from town stores':'Grant the request',n.id,'royalFavorHelp'),choice('Decline the request',n.id,'royalFavorDecline')].join(' ')):'';
 const guides=advisorGuideAvailable(n)?button('Walk me through this settlement',{act:'talkPage',kind:'advisorGuide'})+
  (isRtsRules()?button('Teach me about War Advisors',{act:'talkPage',kind:'warAdvisorGuide'}):''):'';
 const servicesGroup=townResidentWork(n,p)+(work?.type==='tavern'?button('Rent an upstairs room',{act:'talkPage',kind:'tavernRooms'}):'')+
  (services[work?.type]||industryStation(work?.type)?button(services[work.type]??'Use the workshop',{act:'residentService',id:work.id,person:n.id}):'')+
  (researchMageRow(n)?button('Research a building upgrade',{act:'talkPage',kind:'buildingResearch'}):'')+
  (magicLessonData(n)?.teacher?button('Ask about magic lessons',{act:'talkPage',kind:'magicLessons'}):'')+
  (canOpenRequisition(s,p,n)?button(n.advisor?'Requisition from our blacksmith':'Commission arms',{act:'openRequisition',id:n.id}):'')+
  (schedule?.rows?.length?button(schedule.advisor?'Manage workers’ schedules':'Discuss your daily schedule',{act:'talkPage',kind:'residentSchedule'}):'')+
  (canAssign?button('I have a job for you',{act:'talkPage',kind:'jobs'}):'')+hires;
 const everyday=choice('What do you do?',n.id,'work')+choice('Tell me about this settlement',n.id,'town')+
  button('Do you have a quest?',{act:'talkPage',kind:'quests'})+
  (s.warPlanning===1&&!n.child?button('Who can I write to?',{act:'warPostIntroduce',id:n.id}):'');
 const relations=petitionInvite+' '+invite+' '+button('Offer a gift',{act:'talkPage',kind:'gift'})+
  (n.party===p.role?button('Give supplies or gear',{act:'talkPage',kind:'give'}):'')+household+careerButton+
  (sitter?.children?.length?button('Ask about babysitting',{act:'talkPage',kind:'babysitting'}):'');
 const military=talkToWarTrapper(n)+warCaptainOptions(n.id)+(govern&&isCivicCaptain(n)&&!n.royalRegiment?button('Commission a regiment',{act:'commissionRegiment',id:n.id}):'');
 const status='<div class="interaction-identity">'+b+trust+(n.adventurer?'<p class="dim">Signed on with a tavern company.</p>':'')+careerHint+residentTalents(n)+'</div>';
 const specialCards=civicHomeAdvisorPanel(n,p)+nomadResidentPanel(n,p)+report+petition+adventureConversation(n,p);
 return status+interactionBoard(
  specialCards,
  interactionGroup('Conversation',everyday),
  interactionGroup('Work & services',servicesGroup),
  interactionGroup('Relationships',relations),
  interactionGroup('Military duties',military),
  interactionGroup('Guidance',guides),
  interactionGroup('Market',civicMarketStock(n,p))
 );

}

function mayUseGameplay(){
 return mode==='solo'?soloTools.unlocked():mode==='live'&&SELF&&party.identified&&(party.host===true||party.permissions?.includes('gameplay'));
}
function gameplayTargets(){
 return mode==='live'&&party.host?(party.players??[]).filter(p=>p.role!==role&&p.online&&!p.banned&&!p.kicked):[];
}
function soloGameplayAction(a){
 if(!soloTools.unlocked()||a.targetRole!==role)return {ok:false,message:'Unlock Developer Options to edit this character.'};
 const p=me();
 const res=a.op==='view'?{ok:true,message:''}:a.op==='world'?applyDevWorld(s,a.fields):a.op==='character'?applyDevCharacter(s,p,a.fields):a.op==='campaign'?applyDevCampaign(s,p,a.fields):{ok:false,message:'Unsupported gameplay edit.'};
 if(res.ok&&a.op!=='view')put(KEY,s);
 return {...res,gameplay:{targetRole:role,character:devCharacterState(s,p),world:devWorldState(s),campaign:devCampaignState(s,p)}};
}
// Explicit local developer convenience. This never executes against a server,
 // does not bypass any spell's casting predicates, and will not overwrite a
 // character that has already spent SPECIAL points.
function prepareSpellcraftPractice(){
 if(mode!=='solo'||!soloTools.unlocked()||dialogContext?.which!=='gameplayTools')return;
 const p=me(),pane=dialogContext;
 if(p.specialPicks?.length||realmActionChannel(p)||p.combat||p.rest||p.hp<=0){pane.line='Start a fresh solo character before preparing the practice kit.';pane.error=true;body();return;}
 const stats=Object.fromEntries(PROCEDURAL_STATS.map(k=>[k,200]));
 const update=applyDevCharacter(s,p,{special:stats,maxMp:1000,maxSp:400,refill:true});
 if(!update.ok){pane.line=update.message;pane.error=true;body();return;}
 const learn=(id)=>applyRealm(s,role,{action:'specialLearn',id}).ok;
 // Complete legitimate seeded routes, then one sibling per root where it
 // exists. Each route uses normal rank points and real purchase checks.
 for(const stat of PROCEDURAL_STATS){
  for(let tier=1;tier<=8;tier++)for(let j=0;j<4;j++)learn('ps:'+stat+':'+('0'.repeat(tier))+':f'+j);
  for(const branch of ['1','2'])if(proceduralNode(p,'ps:'+stat+':'+branch))for(let j=0;j<4;j++)learn('ps:'+stat+':'+branch+':f'+j);
 }
 const spells=proceduralMediumSkills(p).filter(n=>n.magic);
 const ordered=[],mark=new Set(),add=n=>{if(n&&!mark.has(n.id)){mark.add(n.id);ordered.push(n);}};
 const easy=spells.filter(n=>!n.magic.cooperative&&!n.magic.companion).sort((a,b)=>a.magic.seconds-b.magic.seconds||a.id.localeCompare(b.id));
 for(const e of ['E','A','F','W'])add(easy.find(n=>n.magic.elements.length===1&&n.magic.elements[0]===e));
 add(easy.find(n=>n.magic.support));add(easy.find(n=>n.magic.elements.length===2));add(easy.find(n=>n.magic.elements.length===3&&!n.magic.golem));add(easy.find(n=>n.magic.golem));add(easy.find(n=>n.magic.seconds>=100));
 for(const n of [...easy,...spells])add(n);
 // Fresh practice characters use the primary bar so phone and desktop
 // have a reachable identical layout. The normal core skills remain learned.
 const bar=0;applyRealm(s,role,{action:'skillHotbar',op:'select',bar});
 for(let i=0;i<10;i++)applyRealm(s,role,{action:'skillHotbar',op:'assign',bar,slot:i,id:ordered[i]?.id??null});
 for(const [item,amount] of [['book',1],['water',24],['wood',8],['furn_handTorch',1]])realmEditStock(s,role,{targetRole:role,item,amount});
 // The test materials use real ordinary inventory and equipment actions.
 const equip=applyRealm(s,role,{action:'equip',item:'book'});
 if(!p.portableLight)applyRealm(s,role,{action:'portableLight',item:'furn_handTorch',mode:'belt'});
 if(p.portableLight?.litUntil<=s.time)applyRealm(s,role,{action:'portableLight',item:'furn_handTorch',mode:'light'});
 const drop=applyRealm(s,role,{action:'drop',item:'water',quantity:20});
 put(KEY,s);pane.gameplay=soloGameplayAction({op:'view',targetRole:role}).gameplay;
 pane.line='Prepared '+spells.length+' actual seeded mastery spells and '+Math.min(10,ordered.length)+' hotbar slots. '+(equip.ok?'Grimoire equipped. ':'Equip the grimoire from your inventory. ')+(drop.ok?'Water dropped next to you. ':'Drop water from inventory on dry ground.')+' Close this window and test; refill vitals here when needed.';
 pane.error=false;hud(true);body();
}
// Developer-only material kit: supplies physical blank items, not spell
// knowledge, equipped state, mana, or successful casts.
function prepareSpellMediaMaterials(){
 if(mode!=='solo'||!soloTools.unlocked()||dialogContext?.which!=='gameplayTools')return;
 const p=me(),pane=dialogContext;
 if(p.hp<=0||p.rest||realmIsSoul(p)||realmActionChannel(p)){
  pane.line='Return to a healthy, idle body before adding spell media materials.';pane.error=true;body();return;
 }
 const stock=realmCraftInventory(s,p);let added=[],failed=[];
 for(const [item,want] of [['paper',6],['blankSpellCard',12],['spellDeck',1],['parchmentRoll',1]]){
  const n=Math.max(0,want-(stock[item]??0));if(!n)continue;
  const r=realmEditStock(s,role,{targetRole:role,item,amount:n});
  (r.ok?added:failed).push(n+' '+display(item));
 }
 put(KEY,s);pane.gameplay=soloGameplayAction({op:'view',targetRole:role}).gameplay;
 pane.line=(failed.length?'Could not provide '+failed.join(', ')+'. ':'Spell media materials ready. ')+
  (added.length?'Added '+added.join(', ')+'. ':'')+'Open Inventory → Write & manage spells. Stow weapons, shields and carried tools to leave both hands free, then equip one prepared medium. Test recording and casting normally.';
 pane.error=failed.length>0;hud(true);body();
}
function gameplayFormValues(form){
 const fields={};
 for(const e of form.querySelectorAll('[data-value]')){
  const raw=e.type==='checkbox'?String(e.checked):e.value;
  if(raw!==e.dataset.value&&raw!==''){
   const value=e.type==='number'?Number(raw):e.type==='checkbox'?e.checked:e.type==='time'?(Number(raw.slice(0,2))+Number(raw.slice(3,5))/60):raw;
   if(e.name.startsWith('special.'))(fields.special??={})[e.name.slice(8)]=value;
   else fields[e.name]=value;
  }
 }
 return fields;
}
async function useGameplay(op,fields=null,targetRole=dialogContext?.gameplay?.targetRole??role){
 const pane=dialogContext;
 if(pane?.which!=='gameplayTools'||!mayUseGameplay()||pane.gameplayBusy)return;
 pane.gameplayBusy=true;
 const dmBox=$('body').querySelector('.dm-editor');
 const dmDraft=dmBox?Array.from(dmBox.querySelectorAll('details')).map(d=>({open:d.open,fields:Array.from(d.querySelectorAll('input,select,textarea')).map(f=>({name:f.name,value:f.value,checked:f.checked}))})):null;
 const controls=[...$('body').querySelectorAll('fieldset,#gameplayCharacter,[data-act="refreshGameplay"]')];
 for(const e of controls)e.disabled=true;
 try{
  let reply;
  const ok=await action({action:'partyGameplay',op,targetRole,...(fields?{fields}:{})},true,r=>{reply=r;});
  if(dialogContext!==pane)return;
  if(reply?.gameplay)pane.gameplay=reply.gameplay;
  pane.line=reply?.message??(ok?'Gameplay values refreshed.':'Could not apply gameplay testing changes.');
  pane.error=!ok;hud(true);
 }finally{
  pane.gameplayBusy=false;
  if(dialogContext===pane){body();if(dmDraft){
   const rows=$('body').querySelectorAll('.dm-editor details');
   rows.forEach((d,i)=>{if(!dmDraft[i])return;d.open=dmDraft[i].open;for(const f of d.querySelectorAll('input,select,textarea')){const old=dmDraft[i].fields.find(r=>r.name===f.name);if(old){if(f.type==='checkbox')f.checked=old.checked;else if(f.tagName!=='SELECT'||Array.from(f.options).some(o=>o.value===old.value))f.value=old.value;}}});
  }}
 }
}

function mayEditGameRules(){
 return !mode?SELF||OFFLINE:mode==='solo'||SELF&&role===2&&party.host;
}
function maySeeSightRule(){
 if(mode!=='live')return soloTools.unlocked();
 return mayEditGameRules()||party.host===true||party.permissions?.length>0;
}
function gameOptionsPanel(){
 const source=mode?s:{calendar:{version:1,anchor:30,pace:5},options:get(OPTIONS_KEY)??{}},edit=mayEditGameRules(),groups={};
 for(const [key,f] of Object.entries(REALM_OPTIONS)){
  if(key==='fogRadius'&&!maySeeSightRule()||key==='seasonLengthDays'&&(!mode||s.worldCalendar?.version===1))continue;
  const shown=key==='dayLengthMinutes'&&(!mode||s.worldCalendar?.version===1)?
   {...f,description:'Base day duration in minutes before the global gameplay pace. Changing it does not jump the date or hour.'}:f;
  (groups[f.group]??=[]).push([key,shown]);
 }
 const readouts=Object.entries(groups).map(([name,fields],i)=>{
  const opened=dialogContext.optionGroups?dialogContext.optionGroups.has(name):i===0;
  return '<details data-option-group="'+esc(name)+'"'+(opened?' open':'')+'><summary>'+esc(name)+' · '+fields.length+'</summary>'+
   fields.map(([key,f])=>{
    const value=realmOption(source,key);
    return '<label class="rule-field" data-rule-key="'+esc(key)+'" data-rule-search="'+esc((name+' '+f.label+' '+f.description).toLowerCase())+'"><span><b>'+esc(f.label)+'</b><small>'+esc(f.description)+' Default: '+esc(f.default)+' · Range '+esc(f.min)+' to '+esc(f.max)+'.</small></span>'+
     (edit?'<input aria-label="'+esc(f.label)+'" name="'+esc(key)+'" type="number" required min="'+f.min+'" max="'+f.max+'" step="'+f.step+'" value="'+value+'">':'<output>'+esc(value)+'</output>')+'</label>';
   }).join('')+'</details>';
 }).join('');
 const title=mode?edit?'Changes take effect in this realm after you save. All multiplayer guests use the host’s rules.':'These rules are set by your host.':
  'Set defaults for the next realm you create in this browser. Your current saves won’t change.';
 const bound='<p class="dim">These are supported game rules, not a save-file editor. Placement, display, privacy, and invite permissions still have their own controls.</p>';
 return '<p>'+title+'</p>'+bound+'<label class="rule-filter">Find a setting <input id="ruleFilter" type="search" placeholder="e.g. movement, price, tides" value="'+esc(dialogContext.ruleFilter??'')+'"></label><p id="ruleFilterEmpty" hidden>No matching settings.</p>'+(edit?'<form id="realmOptionsForm" class="realm-options">'+readouts+
  '<div class="realm-options-actions"><button class="prim" type="submit">Save game options</button> '+button('Restore defaults',{act:'realmOptionsReset'})+'</div></form>':
  '<div class="realm-options">'+readouts+'</div>');
}
function filterGameOptions(){
 const q=dialogContext?.ruleFilter?.trim().toLowerCase()??'';
 if(dialogContext?.which!=='gameOptions')return;
 let matches=0;
 for(const group of $('body').querySelectorAll('[data-option-group]')){
  let visible=0;
  for(const row of group.querySelectorAll('[data-rule-search]')){row.hidden=!!q&&!row.dataset.ruleSearch.includes(q);if(!row.hidden)visible++;}
  group.hidden=visible===0;matches+=visible;
  if(q&&visible)group.open=true;
 }
 if($('ruleFilterEmpty'))$('ruleFilterEmpty').hidden=matches>0;
}
async function saveGameOptions(settings){
 if(!mayEditGameRules())return;
 if(!maySeeSightRule()){
  if(settings&&Object.hasOwn(settings,'fogRadius')){
   const {fogRadius,...ordinarySettings}=settings;settings=ordinarySettings;
  }else if(settings===null&&Object.hasOwn(mode?s.options??{}:get(OPTIONS_KEY)??{},'fogRadius')){
   settings=Object.fromEntries(Object.entries(REALM_OPTIONS).filter(([k])=>k!=='fogRadius').map(([k,f])=>[k,f.default]));
  }
 }
 if(!mode){
  const sample={time:30,options:get(OPTIONS_KEY)??{}};const result=setRealmOptions(sample,settings);
  if(result.ok)put(OPTIONS_KEY,sample.options??{});
  if(dialogContext?.which==='gameOptions'){dialogContext.line=result.ok?'Default rules saved for your next new realm.':result.message;dialogContext.error=!result.ok;body();}
  return;
 }
 const ok=await action({action:'realmOptions',settings});
 if(ok&&dialogContext?.which==='gameOptions'){dialogContext.line=settings?'Game options saved.':'Default game options restored.';dialogContext.error=false;body();}
}
function ageText(age){
 if(!Number.isFinite(age))return '';
 age=Math.max(0,Math.floor(age));return age+' '+(age===1?'year':'years');
}
function familyChart(p,fallen=false){
 const scope=dialogContext,rows=familyTree(s,p)??[];
 const people=new Map(rows.filter(r=>r&&typeof r.id==='string').map(r=>[r.id,r]));
 const heirs=new Set(realmHeirs(s,p).map(n=>n.id));
 const name=id=>people.get(id)?.name??id??'Unnamed';
 const self=p.familyIdentity??(p.id+'@'+(p.life??0));
 const current=r=>r.id===self||r.id===p.id;
 const parentsOf=r=>Array.isArray(r.parents)?[...new Set(r.parents.filter(id=>id!==r.id&&people.has(id)))]:[];
 const boards=new Map(),children=new Map(),pending=new Map(),rank=new Map(),queue=[];
 for(const r of people.values()){
  const parents=parentsOf(r);
  pending.set(r.id,parents.length);
  if(!parents.length){queue.push(r.id);rank.set(r.id,0);}
  for(const id of parents){const branches=children.get(id)??[];branches.push(r.id);children.set(id,branches);}
 }
 for(let i=0;i<queue.length;i++){
  const id=queue[i];
  for(const child of children.get(id)??[]){
   rank.set(child,Math.max(rank.get(child)??0,(rank.get(id)??0)+1));
   const n=pending.get(child)-1;pending.set(child,n);
   if(n===0)queue.push(child);
  }
 }
 for(const r of people.values()){
  const g=pending.get(r.id)===0?(rank.get(r.id)??0):-1;
  const board=boards.get(g)??[];board.push(r);boards.set(g,board);
 }
 const card=r=>{
  const parents=parentsOf(r),offspring=children.get(r.id)??[];
  const spouse=typeof r.spouse==='string'?people.get(r.spouse):null;
  const successor=!!r.alive&&(!!r.eligible||heirs.has(r.id));
  const relation=[current(r)?'Current character':typeof r.relation==='string'?r.relation:'',ageText(r.age),r.gender??''].filter(Boolean).join(' · ');
  const label=r.alive?(successor?'Living heir':'Living'):'Deceased';
  return '<article class="family-card" data-family-id="'+esc(r.id)+'" data-family-state="'+(r.alive?(successor?'heir':'alive'):'deceased')+'">'+
   '<div class="family-card-title"><strong>'+esc(r.name??'Unnamed')+'</strong><span>'+label+'</span></div>'+
   (relation?'<small>'+esc(relation)+'</small>':'')+
   (parents.length?'<p><b>Parents:</b> '+esc(parents.map(name).join(', '))+'</p>':'')+
   (spouse?'<p><b>Spouse:</b> '+esc(spouse.name??'Unnamed')+'</p>':'')+
   (offspring.length?'<p><b>Children:</b> '+esc(offspring.map(name).join(', '))+'</p>':'')+
   (!fallen&&r.alive&&s.people[r.id]?.child?childCarePanel(p,s.people[r.id],true)+residentTalents(r):'')+
   (fallen&&successor?'<small>Your heir keeps their own belongings, receives some base stats, and starts with a fresh SPECIAL perk tree. Property follows your will.</small>'+button('Continue as '+(r.name??'this heir'),{act:'succession',choice:'heir',id:r.id}):'')+'</article>';
 };
 const groups=[...boards.entries()].sort(([a],[b])=>(a<0?Infinity:a)-(b<0?Infinity:b));
 const roster=groups.map(([g,members])=>{
  const key=String(g),possible=members.filter(r=>r.alive&&(r.eligible||heirs.has(r.id))).length;
  const shown=scope.familyGroups?.[key]??(g===0||members.some(current)||fallen&&possible>0);
  return '<details class="family-generation" data-family-group="'+key+'"'+(shown?' open':'')+'><summary>'+
   '<span>'+(g<0?'Other relatives':'Generation '+(g+1))+'</span><small>'+members.length+' '+(members.length===1?'person':'people')+(possible?' · '+possible+' '+(possible===1?'living heir':'living heirs'):'')+
   '</small></summary><div class="family-cards">'+members.slice().sort((a,b)=>Number(current(b))-Number(current(a))||String(a.name??'').localeCompare(String(b.name??''))).map(card).join('')+'</div></details>';
 }).join('');
 return roster?'<section class="family-chart" aria-label="Family tree by generation">'+roster+'</section>':'<p class="family-empty">No family relationships have been recorded yet.</p>';
}
const dynastyArchives=new WeakMap();
function queueSoloFallArchive(p){
 if(mode!=='solo'||!p.runEnded||realmHeirs(s,p).length||dynastyArchives.get(s)?.life===(p.life??0))return;
 const world=s,seat=role;
 const state={life:p.life??0,pending:true,error:false};dynastyArchives.set(world,state);
 archiveSoloFall(world,seat).then(ok=>{
  state.error=ok===false;
 },()=>{state.error=true;}).finally(()=>{
  state.pending=false;
  if(mode==='solo'&&world===s&&dialogContext?.which==='fallen')body();
 });
}
const validRecord=v=>v!==null&&typeof v==='object'&&!Array.isArray(v);
function soloRealmValid(world){
 const p=world?.players?.[2];
 return validRecord(world)&&world.v===1&&Number.isInteger(world.seed)&&world.seed>=0&&world.seed<=0xffffffff&&
  Number.isFinite(world.time)&&world.time>=0&&validRecord(p)&&Number.isFinite(p.x)&&Number.isFinite(p.y)&&
  validRecord(p.pack)&&validRecord(p.stats)&&validRecord(p.vision)&&
  ['buildings','claims','nodes','roads','drops','people','foes','markets','known','formations','earth','waters'].every(k=>validRecord(world[k]))&&
  ['shots','fx','log'].every(k=>Array.isArray(world[k]));
}
function downloadSoloRealm(world){
 if(!soloRealmValid(world))return false;
 const url=URL.createObjectURL(new Blob([JSON.stringify({format:'new-age-nights-solo',version:1,realm:world})],{type:'application/json'}));
 const a=document.createElement('a');a.href=url;a.download='new-age-nights-solo.json';a.click();
 setTimeout(()=>URL.revokeObjectURL(url),1000);return true;
}
async function readSaveFile(file){
 if(!file?.size||file.size>12*1024*1024)throw Error('Choose a save file under 12 MB.');
 try{return JSON.parse(await file.text(),(k,v)=>['__proto__','prototype','constructor'].includes(k)?undefined:v);}
 catch{throw Error('Could not read this save file.');}
}
function storeImportedSolo(data){
 const world=data?.format==='new-age-nights-solo'&&data.version===1?data.realm:data;
 if(!soloRealmValid(world))throw Error('Not a supported solo realm save.');
 if((mode==='solo'||get(KEY))&&!confirm('Replace this browser’s solo realm? Download it first if you want to keep a backup.'))return false;
 if(!put(KEY,world))throw Error('The browser could not store this realm. Your previous save was not replaced.');
 put(KEY+'-last','solo');return true;
}
$('exportRealm').onclick=()=>{
 try{$('browserStatus').textContent=downloadSoloRealm(get(KEY))?'Solo backup exported.':'Start or continue a solo realm before exporting.';}
 catch{$('browserStatus').textContent='Browser storage is unavailable. No backup was exported.';}
};
$('importRealm').onclick=()=>$('importRealmFile').click();
$('importRealmFile').onchange=async e=>{
 const file=e.target.files[0];e.target.value='';if(!file)return;
 try{
  const data=await readSaveFile(file);
  if(mode)throw Error('Return to the main menu before importing a save here.');
  if(storeImportedSolo(data)){
   $('resume').hidden=false;$('browserStatus').textContent='Solo realm imported. Choose Continue to play it.';
  }
 }catch(err){$('browserStatus').textContent=err.message;}
};
function showRealmMainMenu(message=''){
 restoreRtsCamera();
 changePerspective(false);net?.close();net=null;travel.reset();mode=null;playLayout();
 $('dialog').close();$('lobby').hidden=false;$('resume').hidden=!(get(KEY)||!OFFLINE&&get(LIVE));
 $('lobbyStatus').textContent=message;
 $('mainMenuLabel').focus({preventScroll:true});
}
function deathLogDate(d){
 if(!d||![d.year,d.month,d.day,d.hour,d.minute].every(Number.isFinite))return '';
 return 'Year '+d.year+' · '+d.month+'/'+d.day+' · '+String(d.hour).padStart(2,'0')+':'+String(d.minute).padStart(2,'0');
}
function personalDeathDetails(raw){
 if(!raw||typeof raw!=='object')return '';
 const meta=[Number.isFinite(raw.age)?'Age '+raw.age:null,deathLogDate(raw.when),Number.isFinite(raw.damage)?'Final hit: '+raw.damage+' HP':null,
  Number.isFinite(raw.food)&&Number.isFinite(raw.water)?'Food '+raw.food+' · Water '+raw.water:null].filter(Boolean);
 return meta.length?'<p class="dim">'+esc(meta.join(' · '))+'</p>':'';
}
function personalDeathLog(p){
 const rows=realmDeathLog(p);
 return '<section class="family-end-status"><h3>Your death log</h3>'+
  (rows.length?'<ol class="chronicle-list">'+rows.map(q=>'<li><strong>'+esc(q.name??'Wayfarer')+': '+esc(realmDeathReason(q))+'</strong>'+personalDeathDetails(q)+'</li>').join('')+'</ol>':
   '<p class="dim">No deaths have been recorded for you in this realm yet.</p>')+'</section>';
}
function deathBriefing(p){
 const q=p.lastRecordedDeath;
 return '<section class="family-end-status"><h3>Cause of death</h3><p><strong>'+esc(realmDeathReason(q??p.deathCause))+'</strong></p>'+personalDeathDetails(q)+'</section>';
}
function showFallen(p){
 const heirs=realmHeirs(s,p),terminal=Boolean(p.runEnded)||!heirs.length;
 if(terminal)queueSoloFallArchive(p);
 const archived=dynastyArchives.get(s),fresh=canStartFreshAfterBleedout(s,p);
 const briefing='<p>'+esc(p.name??'Your wayfarer')+' has died.</p>'+deathBriefing(p);
 if(!terminal)return briefing+'<p>Choose a living heir from your family tree. This life is over, but the realm and your family continue.</p>'+familyChart(p,true);
 const archiveLine=mode==='solo'?(archived?.pending?'Saving a final snapshot…':archived?.error?'The browser could not archive this world. You can still download a copy below.':
  p.runEnded?'A final snapshot of the world was saved.':'You can download the world as it stands.'):
  'The host keeps the final snapshot for this run.';
 const note='<p class="family-end-status" role="status">'+esc(archiveLine)+'</p>';
 return briefing+(fresh?'<p>No living heir remains. Start a new character in this realm with fresh stats and basic food and water. The world and other players keep their progress.</p>':
  '<p>No living heir remains. Your run has ended.</p>')+note+
  '<div class="family-end-actions">'+(fresh?button('Start a new character',{act:'succession',choice:'new'})+' ':'')+
  (mode==='solo'?button('Download final world snapshot',{act:'fallExport'})+' ':'')+
  button('Return to main menu',{act:'endRun'})+'</div>'+familyChart(p,false);
}

const browserVesselId=c=>'browser:'+c.id+':'+c.life;
function soulPartyPanel(){
 const realmRoster=mode==='solo'?realmSoulRoster(s):dialogContext?.soulRoster;
 if(!realmRoster)return party;
 const rows=new Map((realmRoster.saved??[]).map(r=>[r.characterId??r.id,r]));
 if(mode==='solo'||party.host)for(const c of roster.list()){
  const row=rows.get(c.id);
  if(!row)rows.set(c.id,{id:browserVesselId(c),name:c.label+' · This browser',characterId:c.id,savedAt:c.at});
 }
 return {...party,soulRoster:{...realmRoster,saved:[...rows.values()]}};
}
async function refreshSoulRoster(){
 const pane=dialogContext;
 if(mode!=='live'||pane?.which!=='party'||pane.soulBusy||!(party.host||party.permissions?.includes('vessels')||party.permissions?.includes('soulSwap')))return;
 pane.soulBusy=true;
 try{
  let roster;
  const ok=await action({action:'partySoulRoster'},true,r=>{roster=r?.soulRoster;});
  if(dialogContext!==pane)return;
  if(!ok){hint('Could not load the soul roster. Check your developer permissions and try again.');return;}
  pane.soulRoster=roster;body();
 }finally{pane.soulBusy=false;}
}
// Passive world/UI refreshes may replace the sheet markup after an edit
// loses focus. Preserve its unsent draft, without saving or firing changes.
const draftControls='textarea,select:not([multiple]),input:is(:not([type]),[type="text"],[type="number"],[type="search"],[type="email"],[type="tel"],[type="url"],[type="color"])';
function sheetFieldKey(el){
 const form=el.form;
 return el.id||(el.dataset.quantityKey?'transfer:'+el.dataset.quantityKey:null)||(form?.id&&el.name?form.id+'/'+(form.dataset.id??'')+'/'+el.name:null);
}
function reflectDisplayResolution(form){
 const dimensions=form.querySelector('.display-dimensions'),show=form.elements.resolution.value==='custom';
 dimensions.hidden=!show;
 for(const input of dimensions.querySelectorAll('input'))input.disabled=!show;
}
function renderSheetMarkup(root,markup,keepDrafts){
 if(!keepDrafts||root.dataset.rendered===markup)return html(root,markup);
 const drafts=new Map();
 for(const field of root.querySelectorAll(draftControls)){
  const key=sheetFieldKey(field);
  const initial=field.tagName==='SELECT'?(Array.from(field.options).find(o=>o.defaultSelected)??field.options[0])?.value:field.defaultValue;
  if(key&&field.value!==initial&&!field.validity.badInput)drafts.set(key,field.value);
 }
 html(root,markup);
 if(!drafts.size)return;
 for(const field of root.querySelectorAll(draftControls)){
  const key=sheetFieldKey(field),value=drafts.get(key);
  if(value!==undefined&&(field.tagName!=='SELECT'||Array.from(field.options).some(o=>o.value===value)))field.value=value;
 }
 const displayForm=root.querySelector('#displayForm');
 if(displayForm)reflectDisplayResolution(displayForm);
}
function inventoryMassLabel(token){
 if(s.cargoMassVersion!==1||token.startsWith('build:'))return '';
 const kind=token.startsWith('rune:')?'rune':token.startsWith('part:')?token:token.slice(5);
 return studioFormatMass(studioItemMass(kind))+' wt each';
}
const objectStudio=mountObjectStudio($('body'),{massLabel:inventoryMassLabel});
const itemPopups=mountInventoryPopups($('body'),{massLabel:inventoryMassLabel,canOpen:()=>!!mode&&!layoutEditor.active()&&!inventoryDrag.active()});
function inventoryPane(node){
 const windows=typeof realmWindows!=='undefined'?realmWindows:null;
 return node?windows?.contextAt(node)??($('body').contains(node)?dialogContext:null):dialogContext;
}
function liveStockRegion(kind,markup){
 return '<div data-realm-live-stock="'+kind+'">'+markup+'</div>';
}
// Update just the visible stock portion of a parked window after a confirmed
// transfer. Do not run body() (which owns foreground focus, tabs and previews).
function refreshParkedInventory(state,root){
 if(!mode||tooFarFromWorldSheet(state))return false;
 const stock=root.querySelector('[data-realm-live-stock]');
 if(!stock)return false;
 const p=me(),id=state.context,active=dialogContext;
 let markup;
 try{
  // These existing markup generators consult only the pane's UI preferences.
  // Swap that state synchronously; never touch the foreground DOM.
  dialogContext=state;
  const kind=stock.dataset.realmLiveStock;
  if(kind==='pack')markup='<div class="character-cargo">'+packInventoryContents(p)+'</div>'+inventoryDoll(p);
  if(kind==='corpse'&&s.drops[id]?.corpse&&canReachCorpse(s,p,s.drops[id]))markup=corpseInventoryPanel(p,s.drops[id]);
  if(kind==='cart'){
   const cart=bodyCartViews(s).find(c=>c.id===id);
   if(cart&&canReachBodyCart(s,p,cart))markup=cartCargoPanel(cart,p);
  }
  if(kind==='physicalPack')markup=physicalPackPanel(p,id?.ground?id:realmPackView(s,p,id?.id));
  if(kind==='pile')markup=pileBucketContents(p,s.drops[id]);
  if(kind==='areaSearch')markup=areaSearchPanel(p);
  if(kind==='fixture'){
   const v=furnitureUseOptions(s,p,id?.inside?s.buildings[id.inside]:null,id?.id);
   if(v?.fixture&&v.storage)markup=fixtureBucketContents(p,v.fixture,v.storage);
  }
  if((kind==='storage'||kind==='privateStorage')&&s.buildings[id]?.hp>0)
   markup=storageContents(s.buildings[id],kind==='privateStorage');
 }finally{dialogContext=active;}
 if(markup==null)return false;
 if(stock.dataset.rendered!==markup){
  const prior=stock.querySelector('[data-realm-live-stock-scroll]');
  const scroll=prior?[prior.scrollLeft,prior.scrollTop]:null;
  renderSheetMarkup(stock,markup,true);
  if(scroll){const q=stock.querySelector('[data-realm-live-stock-scroll]');if(q){q.scrollLeft=scroll[0];q.scrollTop=scroll[1];}}
  if(state.which==='corpse')paintCatalogPreviews(stock);
  const avatar=state.which==='pack'?stock.querySelector('[data-paper-avatar]'):
   state.which==='corpse'?stock.querySelector('[data-loot-owner=player] [data-paper-avatar]'):null;
  if(avatar)drawInventoryPortrait(avatar,p,realmPackPose(s,p),s.seed);
 }
 return true;
}
// A keybind or a server-side action can change hands while a button in the
// inventory still owns focus. Redraw the open doll on grip changes only.
const visibleHandSignatures=new WeakMap();
function syncHandInventory(p){
 if(!mode||!p||inventoryDrag.pending())return;
 const panels=realmWindows.contexts().filter(state=>state.which==='pack'||state.which==='corpse');
 if(!panels.length)return;
 const grip=realmHandPresentation(p),key=JSON.stringify([p.id,p.life,grip,p.gearEquipped?.weapon,p.gearEquipped?.auxWeapon]);
 for(const state of panels){
  if(visibleHandSignatures.get(state)===key)continue;
  visibleHandSignatures.set(state,key);
  if(state===dialogContext){if(hudDock.sheetVisible())body(true);}
  else realmWindows.invalidate(state);
 }
}
function inventoryChanged(here){
 const windows=typeof realmWindows!=='undefined'?realmWindows:null;
 for(const state of windows?.contexts()??[here]){
  if(state!==dialogContext)windows?.invalidate(state);
 }
 if(dialogContext&&hudDock.sheetVisible())body(true);
}
const associatedInventory=new WeakMap();
function quickStockOf(state){
 if(state?.which==='bodyCart'){
  const c=bodyCartViews(s).find(q=>q.id===state.context);
  if(c&&canReachBodyCart(s,me(),c))return {id:c.id,stock:c.cargo??{},store:'cartStore',take:'cartTake'};
 }
 if(state?.which==='building'){
  const b=s.buildings[state.context];
  if(b&&canInteractProperty(s,me(),b))return {id:b.id,stock:b.stock??{},store:'deposit',take:'withdraw'};
 }
 return null;
}
async function quickStockTransfer(stock,state,item,qty,container,inward,event){
 let reply;
 const ok=await action({action:stock[inward?'take':'store'],id:stock.id,item,qty,quantity:'custom',container},true,res=>{reply=res;});
 if(ok){
  const moves=associatedInventory.get(state)??new Map();
  if(!inward){
   const prior=moves.get(item);
   moves.set(item,{container,qty:(prior?.container===container?prior.qty:0)+(reply?.transferred??qty)});
  }else if(moves.has(item)){
   const prior=moves.get(item),remaining=prior.qty-(reply?.transferred??qty);
   if(remaining>0)moves.set(item,{container,qty:remaining});else moves.delete(item);
  }
  associatedInventory.set(state,moves);
  inventoryChanged(state);
 }else interfaceError(reply?.message??'Could not transfer that item.',event);
}
function bucketStockTarget(state){
 const id=state?.context,p=me();
 if(state?.which==='building'){
  const b=s.buildings[id];
  if(!b?.hp||!canInteractProperty(s,p,b))return null;
  return {id,bag:b.stock??{},store:b.type!=='smith'||ownsPurchasedBusiness(s,p,b),request:(inward)=>({action:inward?'withdraw':'deposit',id})};
 }
 if(state?.which==='bodyCart'){
  const c=bodyCartViews(s).find(x=>x.id===id);
  return c&&canReachBodyCart(s,p,c)?{id,bag:c.cargo??{},store:true,request:inward=>({action:inward?'cartTake':'cartStore',id})}:null;
 }
 if(state?.which==='furniture'){
  const result=furnitureUseOptions(s,p,id?.inside?s.buildings[id.inside]:null,id?.id);
  if(!result?.storage)return null;
  return {id:id.id,bag:Object.fromEntries(result.storage.contents.map(r=>[r.item,r.qty])),store:true,accept:k=>result.storage.accepts.includes(k),
   request:inward=>({action:'furnitureUse',mode:inward?'withdraw':'deposit',id:id.id,...(id.inside?{building:id.inside}:{})})};
 }
 if(state?.which==='areaSearch')return {store:true,request:inward=>({action:'areaSearch',mode:inward?'take':'store'})};
 if(state?.which==='groundPile'){
  const pile=s.drops[id];
  return pile&&!pile.modularDrop&&canTakeDrop(s,p,pile)?{id,bag:pile.pack??{},store:true,request:inward=>({action:'bucketPile',mode:inward?'take':'store',id})}:null;
 }
 return null;
}
async function moveBucketStack(state,source,inward,container,event){
 const stock=bucketStockTarget(state);
 if(!stock||!inventoryTransferItem(source.item))return interfaceError('This storage cannot move that item.',event);
 if(!inward&&(!stock.store||stock.accept&&!stock.accept(source.item)))return interfaceError('This storage does not accept that item.',event);
 let reply;
 const qty=Math.floor(Math.min(999,source.n));
 if(!(qty>0))return;
 const ok=await action({...stock.request(inward),item:source.item,qty,quantity:'custom',...(container&&source.item!=='gold'?{container}:{})},true,res=>{reply=res;});
 if(ok)inventoryChanged(state);
 else interfaceError(reply?.message??'Could not transfer that stack.',event);
}
function bucketTransferTarget(top,step){
 if(!step.source)return null;
 const owned=step.node.closest('[data-bucket-owner]'),other=top?.closest?.('[data-bucket-owner]'),here=inventoryPane(step.node);
 const target=top?.closest?.('[data-inventory-container]')??top?.closest?.('[data-personal-container]')?.querySelector('[data-inventory-container]');
 if(!owned&&other?.dataset.bucketOwner==='stock'&&!other.hasAttribute('data-bucket-proxy')&&here?.which==='pack'){
  const state=inventoryPane(other),container=step.grid?.dataset.inventoryContainer;
  if(bucketStockTarget(state))return {node:target??other,run:e=>moveBucketStack(state,step.source,false,container,e)};
 }
 if(owned?.dataset.bucketOwner==='stock'&&!other&&target&&inventoryPane(target)?.which==='pack'){
  if(bucketStockTarget(here))return {node:target,run:e=>moveBucketStack(here,step.source,true,target.dataset.inventoryContainer,e)};
 }
 if(!owned||!other||owned.dataset.bucketOwner===other.dataset.bucketOwner)return null;
 if(!other.hasAttribute('data-bucket-proxy')&&inventoryPane(other)!==here)return null;
 if(!bucketStockTarget(here))return null;
 const home=owned.dataset.bucketOwner==='player'?owned:other,container=home.dataset.bucketContainer??
  owned.closest('.bucket-exchange')?.querySelector('[data-bucket-owner=player]')?.dataset.bucketContainer;
 return {node:target??other,run:e=>moveBucketStack(here,step.source,owned.dataset.bucketOwner==='stock',container,e)};
}
function inventoryQuickTransfer(step){
 const windows=typeof realmWindows!=='undefined'?realmWindows:null,here=inventoryPane(step.node);
 const pane=windows?.elementFor(here)??($('body').contains(step.node)?$('body'):null);
 if(!pane)return null;
 const bucket=step.node.closest('[data-bucket-owner]');
 if(bucket){
  const opposite=bucket.closest('.bucket-exchange')?.querySelector('[data-bucket-owner="'+(bucket.dataset.bucketOwner==='player'?'stock':'player')+'"]');
  return opposite?bucketTransferTarget(opposite,step)?.run??null:null;
 }
 const contexts=windows?.contexts()??[here];
 if(step.stock){
  if(!contexts.some(state=>state.which==='pack'))return null;
  const stock=quickStockOf(here),item=step.stock.dataset.quickStock??step.stock.dataset.id;
  const qty=stock?.stock[item]??0;
  if(!stock||!qty||!inventoryTransferItem(item))return null;
  const prior=associatedInventory.get(here)?.get(item);
  const container=prior?.container??realmPackView(s,me())?.active??'pockets';
  return e=>quickStockTransfer(stock,here,item,Math.min(999,qty,prior?.qty??Infinity),container,true,e);
 }
 if(here?.which==='pack'&&inventoryTransferItem(step.source.item)){
  for(const state of contexts){
   const stock=quickStockOf(state);
   const element=windows?.elementFor(state);
   if(!stock||!element?.querySelector('[data-quick-stock-container],[data-cart-section="cartTake"]'))continue;
   const container=step.grid.dataset.inventoryContainer??realmPackView(s,me())?.active??'pockets';
   return e=>quickStockTransfer(stock,state,step.source.item,Math.min(999,step.source.n),container,false,e);
  }
 }
 if(here?.which==='corpse'){
  const side=step.node.closest('[data-loot-owner]')?.dataset.lootOwner;
  const opposite=side==='corpse'?'player':side==='player'?'corpse':null;
  if(opposite){
   const receiver=pane.querySelector('[data-loot-owner="'+opposite+'"]');
   const active=realmPackView(s,me())?.active??'pockets';
   const target=opposite==='player'?[...receiver?.querySelectorAll('[data-inventory-container]')??[]].find(n=>n.dataset.inventoryContainer===active)??receiver:receiver;
   const move=target&&corpseTransferTarget(target,step);
   if(move)return move.run;
  }
 }
 const {inventoryTransfer:side,inventoryPeer:from}=step.grid.dataset;
 const peers=[...pane.querySelectorAll('[data-inventory-transfer]')].filter(grid=>grid!==step.grid);
 const other=peers.find(grid=>{
  const {inventoryTransfer,inventoryPeer}=grid.dataset;
  return side==='inline'&&inventoryTransfer==='inline'&&inventoryPeer!==from||
   inventoryPeer===from&&(side==='take'&&inventoryTransfer==='store'||side==='store'&&inventoryTransfer==='take');
 });
 return other?e=>transferInventoryStack(side,from,step.source,e,other.dataset.inventoryPeer,step.node):null;
}
function inventoryExternalTransfer(top,step){
 const here=inventoryPane(step.node);
 const personal=here?.which==='pack'||here?.which==='corpse'&&step.node.closest('[data-loot-owner="player"]');
 if(personal&&top?.closest('[data-skill-slot]')){
  let worn=null;
  try{if(step.wornCell)worn=JSON.parse(step.node.dataset.handDrag??'null');}catch{}
  const key=step.source?.item??worn?.item??step.node.dataset.id;
  const gear=key?.startsWith('gear:')?key.slice(5):worn?.gear;
  const kind=gear?me().gearItems?.[gear]?.kind:key;
  const token=kind&&Object.hasOwn(WEAPONS,kind)&&realmWeaponMountOptions(kind).length?
   (gear?'weapon:gear:'+gear:'weapon:item:'+kind):null;
  if(token)return skillHud.weaponDrop(top,token);
  return {node:top.closest('[data-skill-slot]'),run:e=>interfaceError('Only a weapon from your inventory can be assigned here.',e)};
 }
 return bucketTransferTarget(top,step)??corpseTransferTarget(top,step);
}
async function inventoryDragAction(operation,id,move,event,node){
 const here=inventoryPane(node);let reply;
 const ok=await action({action:'carryPack',mode:operation,id,...move},true,res=>{reply=res;});
 if(!ok){interfaceError(reply?.message||(operation==='dropGrid'?'Could not drop the selected item.':'Could not rearrange the inventory.'),event);return;}
 if(here?.which==='physicalPack'&&here.context?.id===id&&reply?.pack)here.context=reply.pack;
 inventoryChanged(here);
}
function inventoryEquipmentSource(grid,stack,node){
 if(inventoryPane(node)?.which!=='pack')return null;
 const container=grid?.dataset.inventoryContainer??(realmPackView(s,me())?.active??'pockets');
 if(grid?.hasAttribute('data-grid-reorder-disabled'))return null;
 const key=stack?.item??node?.dataset.id;
 if(!key)return null;
 if(key.startsWith('gear:'))return {container,gear:key.slice(5)};
 if(key.startsWith('pack:'))return {container,pack:key.slice(5)};
 if(inventoryTransferItem(key)||key.startsWith('part:')||key.startsWith('rune:'))return {container,item:key,...(Number.isSafeInteger(stack?.n)&&stack.n>0?{qty:Math.min(999,stack.n)}:{})};
 return null;
}
async function transferInventoryStack(mode,other,source,event,destination,node){
 const here=inventoryPane(node);
 if(mode==='inline'){
  if(here?.which!=='pack'||!other||!destination||other===destination)return;
  const gear=source.item.startsWith('gear:')?{gear:source.item.slice(5)}:source.item.startsWith('pack:')?{pack:source.item.slice(5)}:null;
  if(gear)return equipInventorySlot({container:destination},{container:other,...gear,...(gear.gear&&me().gearItems?.[gear.gear]?.kind==='spellCard'?{qty:source.n}:{})},event,node);
  if(!inventoryTransferItem(source.item))return;
  let reply;
  const ok=await action({action:'carryPack',mode:'take',id:other,other:destination,item:source.item,
   qty:Math.min(999,source.n)},true,res=>{reply=res;});
  if(!ok){interfaceError(reply?.message??'Could not move that stack.',event);return;}
  inventoryChanged(here);return;
 }
 const id=here?.context?.id;
 if(here?.which!=='physicalPack'||!id||!other||other===id||!['take','store'].includes(mode)||!inventoryTransferItem(source.item))return;
 let reply;
 const ok=await action({action:'carryPack',mode,id,other,item:source.item,qty:Math.min(999,source.n)},true,res=>{reply=res;});
 if(!ok){interfaceError(reply?.message??'Could not move that stack.',event);return;}
 if(reply?.pack)here.context=reply.pack;
 inventoryChanged(here);
}
async function equipInventorySlot(target,source,event,node){
 const here=inventoryPane(node);if(here?.which!=='pack'||!source)return;
 let reply;
 const ok=await action({action:'equipmentDrag',target,source},true,res=>{reply=res;});
 if(!ok){interfaceError(reply?.message??'That item cannot be moved there.',event);return;}
 inventoryChanged(here);
}
async function dropWornHand(source,event,node){
 const here=inventoryPane(node);let reply;
 const ok=await action({action:'equipmentDrag',target:{ground:true},source},true,res=>{reply=res;});
 if(!ok){interfaceError(reply?.message??'That item cannot be dropped here.',event);return;}
 inventoryChanged(here);
}
const inventoryDrag=mountInventoryDrag(document.body,{
 externalTransfer:inventoryExternalTransfer,quickTransfer:inventoryQuickTransfer,
 canMove:(node,quick)=>!!mode&&!criticalSheet()&&!layoutEditor.active()&&!itemPopups.heldActions()&&(node.closest?.('[data-bucket-owner]')|| (quick?['pack','physicalPack','corpse','building','bodyCart']:['pack','physicalPack','corpse']).includes(inventoryPane(node)?.which)),
 hideDetails:()=>itemPopups.close(),onError:interfaceError,equipIntoSlot:equipInventorySlot,equipmentSource:inventoryEquipmentSource,transferBetween:transferInventoryStack,
 isWorldTarget:target=>target===canvas,
 dropWornIntoWorld:dropWornHand,
 rearrange:(id,move,event,node)=>inventoryDragAction('rearrange',id,move,event,node),
 dropIntoWorld:(id,move,event,node)=>inventoryDragAction('dropGrid',id,move,event,node)
});
let paintedInventoryAvatar=null;
const corpsePortraits=new WeakSet();
function body(keepDrafts=false){
 if((['pack','physicalPack','corpse'].includes(dialogContext?.which)||$('body').querySelector('[data-bucket-owner]'))&&inventoryDrag.pending())return;
 if(!dialogContext||hudSheet.hasAttribute('data-sheet-minimized'))return;
 if(dialogContext.error&&dialogContext.line){
  const point=interfaceFeedback.current()??dialogContext.feedbackPoint??
   interfaceFeedback.pointFrom(hudSheet.querySelector('#title'));
  if(interfaceFeedback.show(dialogContext.line,point)){dialogContext.line='';dialogContext.error=false;}
 }
 const {which,context}=dialogContext,p=me(),b=s.buildings[context],h=$('body');
 const oldSpecialBoard=which==='special'?h.querySelector('[data-special-board]'):null;
 const oldSpecialCenter=oldSpecialBoard?{x:(oldSpecialBoard.scrollLeft+oldSpecialBoard.clientWidth/2-Number(oldSpecialBoard.dataset.ox))/Number(oldSpecialBoard.dataset.scale),
  y:(oldSpecialBoard.scrollTop+oldSpecialBoard.clientHeight/2-Number(oldSpecialBoard.dataset.oy))/Number(oldSpecialBoard.dataset.scale)}:null;
 syncCharacterTabs(which);
 if(which==='spellMedia'){
  $('title').textContent='Spell media';$('sheetSection').textContent='Scrolls, cards and parchment';
  $('dialog').dataset.sheet=which;$('dialog').classList.add('wide-workshop');
  $('dialog').classList.remove('object-studio-sheet');
  delete h.dataset.rendered;spellMediaUI?.renderEditor(h,context);return;
 }
 if(which==='elementalGrimoire'){
  $('title').textContent='Grimoire';$('sheetSection').textContent='Spell writing';
  $('dialog').dataset.sheet=which;$('dialog').classList.add('wide-workshop');
  $('dialog').classList.remove('object-studio-sheet');
  delete h.dataset.rendered;
  elementalUI.renderEditor(h,context);return;
 }
 if(which==='battlePlan'){
  $('title').textContent=context?.readOnly?'Battle plan · sealed copy':'Battle plan';
  $('sheetSection').textContent='Command tent';
  $('dialog').dataset.sheet=which;$('dialog').classList.add('wide-workshop'); $('dialog').classList.remove('object-studio-sheet');
  const w=context?.readOnly?null:warControls();
  if(w&&(!w.camp?.nearTable&&!w.watch?.nearAdvisor||w.camp?.id!==context?.camp?.id||w.status&&!['draft','resting'].includes(w.status.phase))){
   if(!panelFrame?.ready)replacePanelMarkup(()=>battlePlanner.render(h,null,dialogContext));else battlePlanner.render(h,null,dialogContext);return;
  }
  if(!panelFrame?.ready)replacePanelMarkup(()=>battlePlanner.render(h,context,dialogContext));else battlePlanner.render(h,context,dialogContext);return;
 }
 if(which==='releaseNotes'){
  const shell=$('dialog');
  $('title').textContent='Recent changes';$('sheetSection').textContent='New Age Nights';
  shell.dataset.sheet=which;shell.classList.remove('wide-workshop');shell.classList.remove('object-studio-sheet');
  const renderNotes=()=>{
   let panel=h.querySelector('.release-notes-panel');
   if(!panel){
    panel=document.createElement('div');panel.className='lobby-history release-notes-panel';
    delete h.dataset.rendered;h.replaceChildren(panel);
   }
   releaseNotices.render(panel);
  };
  if(!panelFrame?.ready)replacePanelMarkup(renderNotes);else renderNotes();
  return;
 }
 const corpse=which==='corpse'?s.drops[context]:null;
 const title=which==='physicalPack'?carryPackLabel(context?.kind):which==='corpse'?corpseName(p,corpse)+' · loot':b&&which==='building'?display(b.type):({husbandry:'Animal husbandry',livestock:'Animal care',posthouse:'Post Office',postalNote:'Note',warCamp:'War party & siege camp',fieldCampStaff:'Field camp command table',warAdvisor:'War advisor',warPolicy:'Camp entry rules',warChallenge:'Gate watch',requisition:'Requisition',boat:'Boat',bodyCart:'Handcart',groundPile:'Ground pile',areaSearch:'Search the area',social:context!=null?(s.players[context]?.name??'Player interaction'):'Friends',fallen:'Game over',soulSuccession:'Choose an heir',rescue:'Rescue a player',familyTree:'Family tree',saves:'Earlier cloud realms',party:'Players and developer options',settings:'Settings',gameOptions:'Game rules',chronicle:'Chronicle',talk:'Talk',sound:'Sound settings',connections:'GitHub backups',inGame:'In-game menu',save:'Save',load:'Load',display:'Display settings',build:'Build a settlement',buildGuide:'Before you build',foundFaction:'Found your faction',construction:'Construction site',bed:'Rest in bed',lockedDoor:'Locked door',help:'Controls',special:'S.P.E.C.I.A.L.',skills:'Skills',pack:'Your pack',crafting:'Crafting',spellbook:'Spellbook',quests:'Quest journal',ledger:'Town ledger',site:context?.name,resident:s.people[context]?.name,node:context?.label,terrain:'Terrain and water',furniture:'Furniture',ballista:'Mini-ballista'})[which]??'New Age Nights: Death of Retribution';
 $('title').textContent=which==='fieldCampPolicy'?'Gate permissions':which==='fieldCampEntry'?'Request camp entry':which==='developerTools'?'Developer options':which==='gameplayTools'?'Gameplay editor':which==='pack'?'Inventory':title;
 const sections={social:'Relationships',fallen:'Succession',familyTree:'Household',pack:'Character',crafting:'Character',spellbook:'Character',special:'Character',skills:'Character',quests:'Journal',chronicle:'Journal',ledger:'Settlement',
  build:'Settlement',construction:'Settlement',requisition:'Settlement',building:'Interior',furniture:'Interior',resident:'Conversation',parley:'Diplomacy',site:'Travel',
  lockedDoor:'Interaction',bed:'Interaction',corpse:'Scavenging',areaSearch:'Scavenging',bodyCart:'Hauling',node:'Field notes',terrain:'Field notes',ballista:'Interaction',
  party:'Campaign',inGame:'New Age Nights',save:'In-game menu',load:'Save',saves:'Main menu',talk:'Nearby speech',connections:'Settings',settings:'System',
  gameOptions:'Settings',display:'Settings',sound:'Settings',help:'System'};
 const shell=$('dialog');shell.dataset.sheet=which;
 $('sheetSection').textContent=sections[which]??'New Age Nights';
 shell.classList.toggle('wide-workshop',isCharacterPage(which)||['site','ledger','party','fallen','familyTree','soulSuccession','corpse','areaSearch','gameplayTools'].includes(which)||
  which==='building'&&(['market','smith'].includes(b?.type)||industryStation(b?.type)));
 let out='';
 if(which==='posthouse')out=warPostPanel(warPostData(),context,dialogContext);
 if(which==='postalNote')out=warPostNoteMarkup(context)+button('Back to inventory',{act:'warPostBackToPack'});
 if(which==='warCamp')out=warCampPanel();
 if(which==='fieldCampStaff')out=fieldCampStaffPanel();
 if(which==='warAdvisor')out=warAdvisorPanel();
 if(which==='warPolicy')out=warPolicyPanel();
 if(which==='fieldCampPolicy'||which==='fieldCampEntry')out=fieldCampAccessPanel(which);
 if(which==='warChallenge')out=warChallengePanel();
 if(which==='social'){
  const q=s.players[context],near=q&&!q.ghost&&!q.offline&&q.hp>0&&active.includes(Number(context))&&distance(p,q)<=1.85&&
   (p.inside??null)===(q.inside??null)&&matchingHouseFloor(p,q);
  const peers=q&&!q.ghost?{...socialPeers,[context]:{name:q.name??'Wayfarer',online:active.includes(Number(context)),...socialPeers[context]}}:socialPeers;
  out=socialPane({role,target:context,view:mode==='solo'?realmSocialView(s,role):s.socialView,peers,near,button,esc,memberTabs:dialogContext.factionMemberTabs})+
   (context!=null?interactionBoard(interactionGroup('Care',bandageTreatment(p,q)),interactionGroup('Military duties',warCaptainOptions(q?.id)))+perspectiveConversation(perspectiveView(),q,{button}):'');
 }
 if(which==='areaSearch')out=liveStockRegion('areaSearch',areaSearchPanel(p));
 if(which==='groundPile'){
  const pile=s.drops[context],rows=pile&&canTakeDrop(s,p,pile)?list(pile.pack).filter(([k])=>inventoryTransferItem(k)):[];
  const modular=pile?.modularDropView??realmModularDropView(s,p,pile);
  if(modular)out='<div class="row"><strong>'+esc(modular.name+(modular.n>1?' × '+modular.n:''))+'</strong>'+button('Take item',{act:'pickup',id:context})+(modular.kind==='spellCard'?button('Inscribe card here',{act:'spellMediaOpen',kind:'card',drop:context}):'')+'</div>';
  else out=liveStockRegion('pile',pileBucketContents(p,pile))+(rows.some(([k,n])=>k==='blankSpellCard'&&n>0)?button('Inscribe card here',{act:'spellMediaOpen',kind:'card',drop:context}):'')+
   (rows.length||pile?.warPlanPapers?.length?button('Take what fits',{act:'pickup',id:context}):'')+
   (s.carryPacksVersion===1&&rows.some(([k])=>k==='wood')?carryPackAct('Carry logs by hand','liftLogs',{drop:context}):'');
  if(pile&&!pile.inside&&!p.inside&&(rows.length||modular)&&(p.pack?.shovel||p.earthHands==='shovel'))out+=button('Bury hidden cache',{act:'buryCache',id:context});

 }
 if(which==='corpse'){
  const c=corpse?.corpse;
  const accessible=c&&canReachCorpse(s,p,corpse);
  out=!c?'<p class="dim">The body is no longer here.</p>':!accessible?'<p class="dim">Stand within reach of the remains to take anything.</p>':
   liveStockRegion('corpse',corpseInventoryPanel(p,corpse))+
   (c.meat>0?'<p><strong>Meat available: '+c.meat+'</strong></p>'+button('Harvest 1 Meat',{act:'harvestCorpse',id:context}):'')+
   '<p>'+(!p.bodyCarry&&!p.bodyCart?button('Carry body',{act:'carryCorpse',id:context}):'')+
    bodyCartViews(s).filter(q=>canReachBodyCart(s,p,q)&&distance(q,corpse)<=2.2&&(q.bodyIds?.length??0)<3).slice(0,1)
     .map(q=>button('Load onto nearby handcart',{act:'loadBodyCart',id:q.id,body:context})).join('')+'</p>';
 }
 if(which==='boat')out=boatPanel(p,context);
 if(which==='bodyCart'){
  const c=bodyCartViews(s).find(q=>q.id===context),held=corpseOnActor(s,p);
  const bodies=c?.bodyIds?.map(id=>s.drops[id]).filter(d=>d?.corpse)??[];
  out=!c?'<p class="dim">The handcart is no longer here.</p>':
   '<p>Body spaces: '+bodies.length+'/3. Hitch the handcart and walk to pull it outdoors.</p>'+
   (canReachBodyCart(s,p,c)?'<p>'+(civicCartCargo(s,p,c)?'This is the faction’s shared handcart. You can load or take supplies here.':
    c.nomadJourney&&s.nomadJourneys?.[c.nomadJourney]?.phase!=='settled'?
    'The nomad hauler pulls this cart. You can load or take supplies here.':
    c.tipped?button('Right tipped cart',{act:'rightBodyCart',id:context}):button(p.bodyCart===c.id?'Unhitch cart':'Hitch cart',{act:'hitchBodyCart',id:context}))+
    (held&&bodies.length<3&&!civicCartCargo(s,p,c)?' '+button('Load carried body',{act:'loadBodyCart',id:context}):'')+'</p>'+
    liveStockRegion('cart',cartCargoPanel(c,p))+((mode==='solo'?c.livestockLoad:(s.husbandry?.cartAnimals??[]).some(o=>o.cart===c.id))?
    '<p>Livestock crate: 16 cargo space. Use the cart while holding your crook to unload.</p>':'')+(canPackBodyCart(s,p,c)?'<p>'+button('Pack up empty handcart',{act:'packBodyCart',id:context})+'</p>':'')+bodies.map(d=>'<article class="loot-card"><strong>'+esc(corpseName(p,d))+'</strong>'+button('Unload at your feet',{act:'unloadBodyCart',id:context,body:d.id})+'</article>').join(''):
    '<p class="dim">Stand within reach of a handcart you are allowed to use.</p>');
 }
 if(which==='familyTree'){
  const kin=[...Object.values(s.people),...Object.values(s.players)].filter(n=>n!==p&&n.hp>0&&!n.dead&&!n.creature&&!n.wild&&!n.rescue&&!n.ghost&&!realmIsSoul(n)&&canSpeakToCitizen(s,p,n));
  out='<p class="dim">A living heir can carry on your run. Continuing as an heir is separate from inheriting belongings.</p>'+
   '<details><summary>Last will and testament</summary><p>Name a living character beside you to inherit your personal belongings on permanent death. Gifts already made stay with their owners. Without a surviving recipient, the estate becomes unclaimed.</p>'+
   (p.estateWill?'<p>Named recipient: <b>'+esc(p.estateWill.name)+'</b></p>'+button('Clear will',{act:'estateWill'}):'<p>No recipient named.</p>')+
   (kin.length?'<div class="replyChoices">'+kin.sort((a,b)=>distance(p,a)-distance(p,b)).slice(0,16).map(n=>button('Name '+(n.name??'Wayfarer'),{act:'estateWill',target:n.id})).join(' ')+'</div>':'<p>Stand beside the person you wish to name, then open this menu.</p>')+'</details>'+familyChart(p);
 }
 if(which==='fallen')out=showFallen(p);
 if(which==='soulSuccession')out=deathBriefing(p)+'<p>Choose a living heir to take over. Property follows your will, not your choice of character. Or close this screen to remain a ghost.</p>'+familyChart(p,true);
 if(which==='rescue')out=rescuePane(context);
 if(which==='display'){
  const d=screenSettings.current(),pick=(value,label,current)=>'<option value="'+value+'"'+(value===current?' selected':'')+'>'+label+'</option>';
  const status=screenSettings.status();
  out='<form id="displayForm" class="display-settings"><label>Window mode <select name="mode">'+
   pick('windowed','Windowed',d.mode)+pick('borderless','Fit browser window',d.mode==='fullscreen'?'borderless':d.mode)+'</select></label>'+
   '<label>World view <select name="worldView">'+perspectiveOptions(perspectiveView(),mode?selectedPerspective():viewStyle==='flat'?'classic':'orthographic')+'</select></label><p class="dim">Classic and Orthographic are available to everyone. Other perspectives must be learned from a rare teacher. Unlocks belong to this character.</p>'+
   '<label>Distance fog <select name="distanceFog">'+pick('standard','Standard',fogPreference)+pick('low','Low-power (closer fog)',fogPreference)+pick('off','Off',fogPreference)+'</select></label>'+
   '<label>Render resolution <select name="resolution">'+pick('auto','Match display (Auto)',d.resolution)+pick('custom','Custom',d.resolution)+'</select></label>'+
   '<div class="display-dimensions"'+(d.resolution==='auto'?' hidden':'')+'><label>Width <input name="width" type="number" min="320" max="4096" step="1" required'+(d.resolution==='auto'?' disabled':'')+' value="'+d.width+'"></label>'+
   '<label>Height <input name="height" type="number" min="180" max="4096" step="1" required'+(d.resolution==='auto'?' disabled':'')+' value="'+d.height+'"></label></div>'+
   '<p class="dim">Custom sizes keep their aspect ratio. '+
   (status?'Current render: '+status.join(' × ')+'. ':'')+'</p>'+
   '<p class="dim"><kbd>V</kbd> cycles only perspectives this character has learned, returning to your normal view after the last. Classic 2D and Orthographic 3D are changed here in Display, not with V.</p>'+
   '<button class="prim" type="submit">Apply display settings</button><p id="displayResult" role="status"></p></form>'+
   (mode?'<section class="perspective-conversation"><h3>Perspective training</h3><p>Seek an experienced teacher to learn a new viewpoint, or train alone with higher level and SPECIAL requirements. Each lesson is a timed sequence with three rounds. Camera mastery belongs only to this character.</p>'+
    (perspectiveView()?.available??[]).filter(q=>q.tier>0&&!q.unlocked).map(q=>'<div class="row"><span><strong>'+esc(q.name)+'</strong><small>'+esc('Teacher: level '+q.level+' · Perception '+q.perception+' · Intelligence '+q.intelligence+(q.kind==='magic'?' · all three advanced views required':'')+(q.selfEligible?' · Self-training available':' · Seek a teacher'))+'</small></span>'+(q.selfEligible?button('Train alone',{act:'perspectiveAction',op:'begin',teacherId:'self',perspective:q.id}):'')+'</div>').join('')+'</section>':'');
 }
 if(which==='help')out='<div class="control-guide"><details open><summary>Move and look</summary><p><kbd>WASD</kbd> or drag to walk. Tap <kbd>C</kbd>, press <kbd>D-pad Down</kbd> on a controller, or tap <b>Sneak</b> beside Sprint on a mobile touchscreen. Hold <kbd>Shift</kbd> while walking to sprint; standing still restores stamina twice as fast as walking. On touch, toggle <b>Sprint</b> to start at 25 stamina or more. Point the mouse to face a direction. Middle-drag pans. Use <kbd>↑</kbd> / <kbd>↓</kbd> or the wheel to zoom. On touch, pinch to zoom. On controllers, use the shoulder buttons. <kbd>V</kbd> cycles this character’s learned perspectives and returns to the normal view. Classic 2D and Orthographic 3D are selected in Display.</p></details><details><summary>Interact and build</summary><p>Tap or click a target to interact. On desktop, double-click a world object or terrain to inspect it. On touch, hold still on a terrain hex to inspect it. Hold the left mouse button and move between nearby resources. Each cooldown gathers from the eligible resource under the cursor. Release to stop. Use <kbd>E</kbd> for nearby people and doors. Hold <kbd>Shift</kbd> + left click with a pickaxe or shovel to excavate. <kbd>Alt</kbd>-click selects an object, and <kbd>B</kbd> opens Build. Press <kbd>Escape</kbd> or right-click to cancel a placement (right-click removes the last flag when marking a market). Raise a claim flag, then build shelter and storage.</p></details><details><summary>Combat and companies</summary><p><kbd>Space</kbd> attacks on desktop; left-click selects, interacts or gathers. With a bow or crossbow, hold left-click over an enemy or clear ground, scroll to set shot elevation, then release to fire. On touch, double-tap the map to attack in that direction; a single tap still interacts. While carrying a body, Attack puts it down instead. Click or tap frozen water to lift one ice block with a free hand. Aim ahead and use Attack to set it in the next hex. Hold right-click or <kbd>Q</kbd> to guard on desktop. On mobile, tap <b>Block</b> to raise or lower your guard. Pressing Block before your attack lands cancels it, but the normal recovery still applies. <kbd>X</kbd> toggles normal attacks and magic casting. Open the Spellbook from the three-line menu; <kbd>H</kbd> heals and <kbd>R</kbd> shields. Use the action bar or <kbd>Shift</kbd> + <kbd>1–7</kbd> for unlocked SPECIAL moves. Interact with the command table inside the command tent to edit the battle plan. After Prepare for battle, say “Battle row 3” (or another number), then “Attack!” to start that row from its own place. Swapping to the front is optional.</p></details><details><summary>Menus</summary><p>Press <kbd>Escape</kbd> when nothing else needs it to open the In-game menu. On a controller, Back also works, or open quick controls with Menu and choose <b>In-game menu</b>. On touch, use the ☰ button.</p></details><details><summary>Performance</summary><p id="performanceReadout" class="dim"></p></details></div>';

 if(which==='help'&&isRtsRules())out=out.replace('<details><summary>Menus','<details><summary>Command mode</summary><p>Talk to your War advisor to enter Command mode. Left-click or drag a box to select. Right-click to move; right-drag sets facing. On touch, select or drag, then double-tap to move. Use Set facing to drag a destination and bearing. Open Talk with Enter or talk to your War advisor for groups of spoken orders. Call “Captain 1, 2” or “Melee + ranged”, wait for “Sir!”, then give the order. Right-click a hostile unit to charge in its direction. Troops stop for nearby enemies on ordinary moves and resume their destination. Hold Shift to queue a map order. Ctrl + a number saves a control group. Use the minimap or arrow keys to pan. Escape returns to your character. Say March on foot to form up in columns behind you, or Hold to leave the troops where they stand. If the War Advisor falls, use Shout to give orders directly to troops who can hear you. Recruit from a Post Office.</p></details><details><summary>Menus');
 if(which==='sound')out='<form class="display-settings" id="soundForm"><label><input name="muted" type="checkbox"'+(audioPref.muted?' checked':'')+'> Mute sound effects</label><label>Sound volume <input name="volume" type="range" min="0" max="100" value="'+audioPref.volume+'"></label><button class="prim" type="submit">Save sound settings</button><p class="dim">Applies to this browser, not the realm or other players. <a target="_blank" rel="noopener" href="'+esc(new URL('./realm-sound-credits.html',import.meta.url).href)+'">Sound credits</a></p></form>';
 if(which==='inGame')out='<div class="realm-session-menu"'+(dialogContext.exiting?' aria-busy="true"':'')+'>'+[
  ['Resume','resumeGame'],['Save','openSave'],['Settings','settings'],['Exit realm','exitRealm']
 ].map(([label,act])=>dialogContext.exiting?'<button type="button" disabled>'+esc(label)+'</button>':button(label,{act})).join('')+'</div><p class="realm-session-note dim">Exit realm saves your progress and returns to the main menu.</p>';
 if(which==='save')out='<div class="realm-save-tools">'+
  (mode==='solo'?'<h3>Realm</h3><p>Your browser keeps one solo realm. Download a backup to keep a separate copy.</p>'+
   '<div class="commands">'+button('Save realm now',{act:'saveRealmNow'})+button('Download realm',{act:'downloadRealm'})+'</div>':
   '<h3>Realm</h3><p>The host saves this multiplayer realm automatically.</p>'+
   (SELF&&party.host?'<div class="commands">'+button('Export charted world transfer',{act:'localExport',kind:'world'})+button('Export hero transfer',{act:'localExport',kind:'player'})+'</div><p class="dim">Only share signed transfer files with a host you trust.</p>':''))+
  '<h3>Character</h3><div class="commands">'+
  (isLiving(p)?button('Save living copy',{act:'saveLivingCopy'})+button('Download living copy',{act:'downloadLivingCopy'}):'<p class="dim">A living, upright character is needed to make a copy.</p>')+
  '</div><h3>Load</h3><p>Import a downloaded character or realm.</p>'+button('Load',{act:'openLoad'})+'</div>';
 if(which==='load')out='<div class="realm-save-tools"><h3>Character</h3><form id="importLivingForm"><label>Living character file <input name="file" type="file" accept=".json,application/json" required></label> <button type="submit">Import character</button></form><p class="dim">The character becomes available in character creation. This does not replace your current hero.</p>'+
  '<h3>Solo realm</h3><form id="importSoloForm"><label>Solo realm file <input name="file" type="file" accept=".json,application/json" required></label> <button type="submit">Import realm</button></form><p class="dim">Replaces this browser’s solo save after you confirm.'+(mode==='solo'?' Returns you to the main menu so you can continue the imported realm.':' Your current multiplayer realm stays open.')+'</p>'+
  (ON_HOST?transferStagePanel():'')+'</div>';
 if(which==='settings'){
  const options=[['Display','World view, render size and distance fog','displayOptions'],['Sound','Effects and volume','soundOptions'],
   ['Game rules','Difficulty, simulation and world options','gameOptions'],
   ...((mode==='solo'?soloTools.unlocked():party.host||party.permissions?.length)?[['Developer options',mode==='live'?'Developer tools, players and invites':'Realm tools','partyOpen']]:
     mode==='live'?[['Players & invites','Connected players and invitation details','partyOpen']]:[]),
   ...(ON_HOST?[['GitHub backups','Back up hosted realms to a private repository','connections']]:[]),
   ['Controls','Keyboard, touch and controller commands','controls']];
  out='<div class="rpg-setting-list">'+options.map(([label,description,act])=>'<button type="button" data-act="'+act+'"><span><b>'+esc(label)+'</b><small>'+esc(description)+'</small></span><span aria-hidden="true">›</span></button>').join('')+
   '<button type="button" data-act="thoughtBubbles" aria-pressed="'+thoughtBubbles+'"><span><b>Thought bubbles</b><small>Private needs and action feedback. Spoken chat is unaffected.</small></span><span>'+(thoughtBubbles?'On':'Off')+'</span></button></div>';
 }
 if(which==='developerTools'&&localDeveloperControls()&&!mode)out=
  '<p>Developer mode is enabled for this tab. You can change the rules for your next solo realm or start Spectator. Tools that affect a realm are available after you enter it.</p>'+
  '<div class="commands">'+button('Game rules',{act:'gameOptions'})+' '+button('Start Spectator',{act:'developerSpectator'})+'</div>';
 if(which==='gameplayTools'&&mayUseGameplay())out=developerGameplayPanel(dialogContext.gameplay,role,gameplayTargets(),dialogContext.gameplayBusy,dialogContext.dmPoint)+(mode==='solo'&&soloTools.unlocked()?'<section><h3>Spellcraft practice</h3><p class="dim">Fresh solo characters only. Raises SPECIAL to 200, learns genuine seeded branches, assigns a practice hotbar, and supplies a grimoire, lit torch and water. No multiplayer access or source requirements are bypassed.</p>'+button('Prepare spellcraft practice kit',{act:'devSpellcraftPractice'})+' '+button('Refill & reset spellcraft recovery',{act:'devSpellcraftRefill'})+'</section><section><h3>Spell media materials</h3><p class="dim">Top up blank paper, cards, a deck and a parchment roll in the local character’s real inventory. Uses normal inscription, equipment and spell requirements.</p>'+button('Prepare spell media materials',{act:'devSpellMediaMaterials'})+'</section>':'');
 if(which==='gameOptions')out=gameOptionsPanel();
 if(which==='connections')out=connectionsPanel();
 if(which==='talk')out='<form id="talkForm" class="talk-compose" autocomplete="off"><label class="talk-voice">Voice <select name="voice" aria-describedby="talkVoiceHint">'+Object.entries(REALM_VOICES).map(([id,name])=>'<option value="'+id+'"'+(id===talkVoice?' selected':'')+'>'+name+'</option>').join('')+'</select></label><input id="talkInput" name="message" maxlength="360" enterkeyhint="send" aria-label="Message" placeholder="Say something…" required><button class="prim" type="submit">Send</button></form>'+
  '<p id="talkVoiceHint" class="dim">Whisper carries the least; Shout carries the farthest. Hostiles react at 25% clarity or higher.</p><p id="talkStatus" class="talk-status dim" role="status"></p>'+
  '<section class="heard-nearby" aria-labelledby="heardNearbyTitle"><h3 id="heardNearbyTitle">Recently heard</h3><p id="heardNearbyEmpty" class="dim">Nothing heard nearby yet.</p><ol id="heardNearby" tabindex="0" aria-label="Recent nearby speech"></ol></section>';
 if(which==='chronicle')out=personalDeathLog(p)+'<h3>Realm events</h3>'+
  (s.log.length?'<ol class="chronicle-list">'+s.log.slice(-20).reverse().map(v=>'<li>'+esc(v.text)+'</li>').join('')+'</ol>':'<p>No events yet.</p>');
 if(which==='party'&&(mode!=='solo'||soloTools.unlocked()))out=partyPanel(soulPartyPanel(),s,role,mode==='solo',false,true,mayUseGameplay())+(SELF&&mode&&role===2?hubSettings():'')+(createdPartyLink?'<p>Invite link: <input aria-label="Generated invite" id="createdPartyLink" readonly value="'+esc(createdPartyLink)+'"></p>':'');
 if(which==='lockedDoor'){
  const lock=b?.door,call=lock?.knock,ready=call?.role===p.role&&call.ready&&call.expires>s.time&&s.people[call.resident];
  dialogContext.knockMark=JSON.stringify([lock?.locked,lock?.hp,call?.resident,call?.ready,call?.expires]);
  out=!lock?.locked||lock.hp<=0?'<p>This door is no longer locked.</p>':
   '<p>'+esc(display(b.type))+' · Door health '+lock.hp+'</p>'+
   (ready?'<p>'+esc(ready.name)+' has come to the door.</p>'+button('Talk to '+ready.name,{act:'converse',id:ready.id})+' ':
    button('Knock',{act:'doorChoice',id:b.id,mode:'knock'})+' ')+
   ((p.pack.lockpick??0)>0?button('Pick lock · uses one lockpick',{act:'doorChoice',id:b.id,mode:'pick'})+' ':
    '<button type="button" disabled>Pick lock · no lockpicks</button> ')+
   button('Break down door',{act:'doorChoice',id:b.id,mode:'strike'});
  out+=hostClaimControl(b);
 }
 if(which==='bed'&&!canUseBed(s,p))out='<p>This bed is not available. Use an unassigned bed you own or a public bed.</p>';
 else if(which==='bed')out='<p>Rest here to pass time. In co-op the clock speeds up only when everyone is asleep. Choose Wake or press Escape to get up early. Walking and sprinting cannot wake you.</p>'+
  button('Sleep until dawn',{act:'sleep',mode:'dawn'})+' '+button('Nap one hour',{act:'sleep',mode:'hour'})+
  (familyEligibleBed(s,p)?(s.socialView?.spouse?
   '<p>Both of you must choose this at the same bed at night to try for a child.</p>'+button('Try for a child together',{act:'sleep',mode:'family'}):
   '<p>When your spouse agrees to try for a child, wait for them at the bed and join them for the night.</p>'+button('Join your spouse',{act:'sleep',mode:'family'})):'');
 if(which==='construction'){
  const q=s.retribution?workSite(s,context):s.construction?.[context];
  const laborOnly=isLaborOnlyClaimFlag(s,s.construction?.[context]?.type);
  if(s.retribution){
   const owner=q?.kind==='building'?s.construction[context]?.role:s.buildings[q?.flag]?.generated?0:s.buildings[q?.flag]?.owner??2;
   out=q?'<p><b>'+esc(q.label)+'</b> · '+(q.kind==='building'&&q.work>=q.labor?'Labor complete · ':Math.floor(q.work/q.labor*100)+'% labor · ')+esc(q.state)+'</p>'+
    (q.kind==='road'?'<p>Segment '+(q.index+1)+' of '+q.total+'</p>':'')+
    (q.kind==='building'&&q.blocker?'<p><strong>Clear the site first.</strong> '+(s.construction[context]?.civicHome?'Clear the red-marked obstructions from your starter site.':'Clear the surrounding resources yourself, or let workers from the Construction Hut do it.')+'</p>':'')+
    (canBuildSite(s,p,context)&&q.kind==='building'&&q.blocker?.kind==='spring'?button('Cap spring',{act:'clearConstructionSpring',id:context})+' ':'')+
    (laborOnly?'<p><b>Labor only.</b> No materials are needed. Once the ground is clear, stand beside the stakes to raise the flag.</p>':'<p>Required: '+esc(showQty(q.required??q.materials))+'<br>Delivered: '+esc(showQty(q.materials))+'</p>')+
    (laborOnly?'':q.autonomous?'<p>The town crew brings these supplies and builds on site.'+(q.need?' '+esc(q.need)+'.':'')+'</p>':
     '<p>Use Drop off resources to deliver materials from your hands, carried inventories, or a loose pile on the ground beside the site. Once the ground is clear and materials are delivered, stand beside the site to work, even if a Builder is assigned.</p>')+
    ((canBuildSite(s,p,context)||canLaborTownSite(s,p,context))&&Object.keys(q.required??q.materials).length?button('Drop off resources',{act:'deliverConstruction',id:context})+' ':'')+
    (canBuildSite(s,p,context)?button(q.kind==='road'?'Cancel remaining segments':'Cancel site',{act:q.kind==='road'?'cancelRoad':'cancelConstruction',id:context}):''):
    '<p>No pending work remains at this site.</p>';
  }else out=q?'<p><b>'+esc(display(q.type))+'</b> · '+(q.work>=q.labor?'Labor complete · ':Math.floor(q.work/q.labor*100)+'% labor · ')+esc(q.state)+'</p><p>Materials on site: '+esc(showQty(q.materials))+'. Stand within reach to work, or leave the site to an available resident.</p>'+
   (canBuildSite(s,p,q.id)?button('Cancel and drop materials',{act:'cancelConstruction',id:q.id}):''):'<p>No pending work remains at this site.</p>';
 }
 if(which==='foundFaction'){
  const mark=factionVisuals(s),color=mark.color(playerFactionKey(role));
  out='<form id="factionFoundingForm" class="connection-form"><p class="dim">Your faction’s banner, uniforms and territory share this color. Your identity is saved when the first flag is built.</p>'+
   '<label>Faction name <input name="factionName" type="text" maxlength="36" required placeholder="e.g. The Lantern Pact"></label>'+
   '<label>Faction color <input name="factionColor" type="color" value="'+color+'"></label>'+
   '<button type="submit" class="primary">Choose flag site</button></form>';
 }
 if(which==='buildGuide')out='<p>Starting a settlement right away can be especially difficult for new players. Consider getting a handcart to haul equipment and supplies, and finding a group willing to join your nomad expedition first.</p>'+
  button('Venture forth!',{act:'buildGuideAccept'})+' '+button('Play it safe, for now..',{act:'buildGuideDecline'});
 if(which==='build'){
  const groups={commerce:'Commerce',defense:'Defense',housing:'Housing',resources:'Resource gathering',roads:'Roads',settlement:'Settlement',workshops:'Workshops'};
  const listGroup=k=>HOUSING.includes(k)?'housing':['armory','barracks','range','tower','trapperYard','university','jail'].includes(k)?'defense':
   ['bank','granary','market','store','tavern'].includes(k)?'commerce':['gatherer','well','lumber','mine','farmstead'].includes(k)?'resources':
   k==='smith'||industryStation(k)?'workshops':'settlement';
  const tab=Object.hasOwn(groups,dialogContext.buildTab)?dialogContext.buildTab:'settlement',housing=realmHousingBlueprint(s,p.x,p.y),entries=Object.entries(BUILD).filter(([k])=>(realmHousingTier(k)<=0||k===housing)&&!['warTent','warCommand'].includes(k)&&(!['trapperYard','posthouse'].includes(k)||s.warPlanning===1)&&listGroup(k)===tab).map(([k,v])=>{
   const quote=realmBuildingPlacementQuote(s,k,p.x,p.y),level=quote?.tier??1;
   return {id:k,name:v[0]+((level>1||realmHousingTier(k)>0)?' · Level '+level:''),cost:quote?.cost??realmBuildingMaterials(s,k),free:s.freePlay===true,
    labor:usesConstruction(s)||isLaborOnlyClaimFlag(s,k)?(quote?.labor??structureLabor(k)):0,
    purpose:buildPurpose[k]??'Improve this settlement.',action:{label:'Place '+v[0]+((level>1||realmHousingTier(k)>0)?' Level '+level:''),act:'placement',props:{type:k}}};
  });
  const blueprintFlag=territoryAt(s,p.x,p.y),buildBook=researchTownRow(blueprintFlag),hasStudies=Object.values(buildBook?.unlocked??{}).some(t=>t>0);
  if(tab==='defense')entries.unshift(...fortBuildEntries(p));
  const starter=realmCivicHomeAdvice(s,p);
  const orders=Object.values(s.teardowns??{}).filter(q=>teardownVisible(p,q)).sort((a,b)=>distance(p,a)-distance(p,b)).slice(0,12);
  const active=orders.map(q=>{
   const b=q.kind==='building'?s.buildings[q.building??q.target]:null;
   if(q.kind==='building'&&(!b||!canBuildProperty(s,p,b)))return '';
   return '<li>'+esc((b?display(b.type):'Road tile')+' · '+teardownJobText(q))+' '+
    button('Cancel order',{act:'cancelTeardown',kind:q.kind,...(b?{id:b.id}:{x:Math.floor(q.x),y:Math.floor(q.y)})})+'</li>';
  }).filter(Boolean);
  out='<div class="build-categories">'+rpgTabs(rpgCategories(groups),tab,'buildTab','Construction categories')+'</div>'+
   (tab==='housing'?'<p class="dim">Tent stays available anywhere you can build, without needing a flag. Research a Hut at the University to start permanent housing, then Hovel and House. Only the latest researched tier appears here.</p>':'')+
   (hasStudies?'<p class="blueprint-context dim">Blueprints for '+esc(researchTownName(blueprintFlag))+'. The site preview shows the exact level and price at the cursor.</p>':'')+
   (tab==='commerce'?marketBuildTools(p):'')+
   (tab==='roads'?roadBuildTools(p):renderRpgBuild(entries.sort(rpgByName),tab))+
   (tab==='defense'?civicBuildOrders(p,true):'')+
   (s.freePlay===true?'<p class="dim">Free Play: clear, permitted sites finish as soon as you place them.</p>':'')+'<div class="teardown-tools" aria-label="Construction tools">'+button(teardownLabels.building,{act:'teardownMode',kind:'building'})+' '+
   button(teardownLabels.road,{act:'teardownMode',kind:'road'})+' '+button('Craft furniture & town props',{act:'furnitureCatalog'})+' '+button('Craft lights',{act:'furnitureCatalog',filter:'lighting'})+'</div>'+
   (starter?.permitted&&!starter.built&&!starter.site?'<div class="row">'+button('Place my starter home',{act:'resumeStarterHome'})+'</div>':'')+
   (active.length?'<details><summary>Nearby teardown orders</summary><ul>'+active.join('')+'</ul></details>':'')+
   (tab==='defense'&&s.warPlanning===1?campGatehouseOption(p):'')+
   '<details><summary>Placement and materials</summary><p>Level the footprint first. You can stake a site and deliver supplies even when it is obstructed. Red marks show what is in the way of labor: clear resource nodes or let Construction Hut workers clear them, pull up roads that obstruct ordinary buildings, and pack up outdoor furniture. Walls and gates can be built over a road without removing it. For compacted trails, equip a shovel and select Work road hexes in the Roads category or Work road hex in the terrain inspector. Use a shovel to physically excavate a compacted road. Existing roads and bridge construction stay as they were.</p></details>';
 }
 if(which==='saves')out=((get(LIVE+'-guest')??[]).map((r,i)=>'<div class="row"><span>Guest of realm '+esc(r.seed)+'</span>'+button('Rejoin',{act:'rejoinGuest',index:i})+'</div>').join('')+(get(ARCHIVE)??[]).map((r,i)=>'<div class="row"><span>'+esc(r.seed?'Realm '+r.seed:'Earlier cloud realm')+(r.gen>=3?' · Continental frontier':r.gen===2?' · Wide frontier':' · Original geography')+'</span>'+button('Continue',{act:'loadEarlier',index:i})+'</div>').join(''))||'<p>No earlier cloud worlds are stored in this browser.</p>';
 if(which==='pack')out=packInventoryContents(p);
 if(which==='crafting')out=characterCrafting(p);
 if(which==='physicalPack')out=liveStockRegion('physicalPack',physicalPackPanel(p,context?.ground?context:realmPackView(s,p,context?.id)));
 if(which==='spellbook')out=realmSpellbook(p);
 if(which==='skills')out=renderSkillCollection(activeSkills(p,s.time));
 if(which==='special')out=renderSpecialTree(p,dialogContext.specialTab,{
  now:s.time,graftView:dialogContext.specialClass==='cls-the-taxidermist-scavenger-weaver'?(s.subclassGraftView??realmSubclassGraftView(s,p)):null,graftOpen:dialogContext.graftOpen,graftDraft:dialogContext.graftDraft,selectedNode:dialogContext.specialNode,classId:dialogContext.specialClass,zoom:dialogContext.specialZoom,viewportW:oldSpecialBoard?.clientWidth,viewportH:oldSpecialBoard?.clientHeight
 });
 if(which==='quests'){
  const quests=Object.entries(p.quests??{}).sort(([,a],[,b])=>({active:0,offered:1,complete:2,failed:3}[a.state]??4)-({active:0,offered:1,complete:2,failed:3}[b.state]??4)),view=dialogContext.questTab??'journal';
  const entries=view==='leads'?nearSites(s,p.x,p.y,s.settlementGen>=3?190:28,s.settlementGen).slice(0,4).map((q,i)=>({
   id:'lead-'+i,icon:'journal',name:q.name,label:display(q.kind),info:[['Distance',Math.round(distance(p,q))+' tiles']],
   desc:'Follow a road or set a walking goal. Fog clears as you travel.',actions:[rpgButton('Walk there','goto',{x:q.x,y:q.y},true)]
  })):quests.map(([id,q])=>questJournalEntry(p,q,id));
  out=adventureJournal(p)+((s.frontier||s.settlementGen>=2)?rpgTabs({journal:'Journal',leads:'Travel leads'},view,'questTab','Quest sections'):'')+
   renderRpgDossier(entries.sort(rpgByName),dialogContext.rpgFocus?.quests,{section:'quests',name:'Quests',floating:true,iconsOnly:true,
    empty:view==='leads'?'No nearby settlements are marked.':'Visit a farm, village, town, or city and speak to a resident to find a quest.'});
 }
 if(which==='ledger')out=townWorkPanel(p)+summary()+worldLedger()+(s.directed?'<hr><p class="dim">'+esc(catalogLine)+'</p>'+button('Export campaign journal',{act:'exportJournal'}):'');
 if(which==='building'){
  const inside=p.inside&&p.inside===b?.id&&b.hp>0;
  const people=inside?Object.values(s.people).filter(n=>n.inside===b.id&&n.hp>0&&matchingHouseFloor(p,n)):[];
  out=(inside?'<h3>Inside '+esc(display(b.type))+'</h3>'+
   people.map(n=>button('Talk to '+n.name,{act:'converse',id:n.id})).join(' ')+
   (s.retribution&&heroBed(s,p)?' '+button('Rest in bed',{act:'openBed'}):'')+'<hr>':'')+buildingPane(b);
  if(s.husbandry?.version===1&&b?.hp>0&&(b.type==='farmstead'||livestockShelter(s,b.id))){
   const fitted=livestockShelter(s,b.id);
   const ownFarm=fitted&&farmStatusView()?.sites?.find(q=>q.id===b.id);
   out+='<p>'+(fitted?'Livestock shelter fitted. Lead animals here with a crook, then use the entrance to assign the shelter. Crouch while using a separate shelter for isolation.':button(s.freePlay===true?'Fit livestock shelter (Free Play)':'Fit livestock shelter (2 Wood, 2 Fiber)',{act:'livestockAction',op:'shelter',id:b.id}))+'</p>';
   if(ownFarm)out+=renderFarmManagement({sites:[ownFarm]})+(ownFarm.registered?farmBreedingDesk(b):'');
   if(b.type==='farmstead'&&inside)out+=animalCounter(b,true);
  }
 }
 if(which==='terrain'){
  const {x,y}=context,i=Math.floor(x),j=Math.floor(y),tier=roadTier(s,i,j),water=waterAt(s,i,j);
  const snow=s.snowWater?.[cellKey(i,j)]??0,[q,r]=terrainHex(x,y);
  const snowCover=s.fineSnowVersion===1?fineSnowSurface(s,q,r):null;
  const soaked=s.fineSnowWet?.[hexKey(q,r)]??0;
  const drifting=s.snowDriftsVersion===1,shovel=p.earthHands==='shovel'&&activeEarthTool(p)==='shovel';
  const winter=snowCover?.units?'<p>Snow cover: '+snowCover.units+' units ('+snowCover.depth.toFixed(2)+' deep)'+(snowCover.ice?' over ice':'')+
   (drifting?'. '+snowCover.loose+' loose · '+snowCover.packed+' packed. Loose snow can be scooped by hand. Packed snow requires a shovel.':'. Use a shovel to reach the ground below.')+'</p>'+
   (drifting?(shovel?' '+button('Shovel snow',{act:'earthField',mode:'snowShovel',x,y}):
    snowCover.loose&&snowHandAvailable(p)?' '+button('Gather loose snow',{act:'earthField',mode:'snowHand',x,y}):''):''):
   soaked?'<p>Water has absorbed '+soaked+' / '+FINE_SNOW_VOXEL+' snow units toward freezing.</p>':'';
  const ropes=(Array.isArray(s.subclassTrapRows)?s.subclassTrapRows:realmSubclassTrapView(s,p)).filter(t=>t.kind==='rope'&&Math.min(distance(p,t.a),distance(p,t.b))<=1.3);
  const collapses=(Array.isArray(s.subclassTrapRows)?s.subclassTrapRows:realmSubclassTrapView(s,p)).filter(t=>t.kind==='collapsePlan'&&t.canSignal||t.kind==='collapseRubble'&&t.canClear);
  const margin=s.subclassMarginStorageView??realmMarginStorageView(s,p);
  const fieldGrave=(Array.isArray(s.cemeteryScene)?s.cemeteryScene:cemeteryScene(s,p)).find(g=>g.id.startsWith('field-grave-')&&g.state==='collapsed'&&terrainHex(g.x,g.y).join(',')===q+','+r);
  const soil=s.fineSoilVersion===1?'<p>Soil moisture: '+soilMoistureText(s,q,r)+' / 20.0 · '+(soilWaterlogged(s,x,y)?'Waterlogged · ':'')+'Plant vigor '+Math.round(100*soilHealthAt(s,x,y))+'%.</p>':'';
  const material=fineTerrainMaterial(s,q,r),layer=excavationLayer(s,q,r,s.fineEarth?.[hexKey(q,r)]?.n??0);
  const edit=mode=>({act:'earth',fine:true,mode,x,y,volumetric:true});
  const fine=realmHexWaterReadout(s,x,y),ice=fine?.w;
  const waterRows=fine?.stats.filter(([label,value])=>value!=null&&!['Hex','Soil moisture','Ground height'].includes(label))
   .map(([label,value])=>'<div><dt>'+esc(label)+'</dt><dd>'+esc(value)+'</dd></div>').join('')??'';
  out='<p>Hex '+q+', '+r+' · height '+(fine?.ground??fineColumnHeight(s,q,r)).toFixed(3)+' · '+esc(display(material.mineral??material.type))+
   ' · '+(layer.remaining/10).toFixed(1)+' / 10.0 material'+
   (material.depthKm?' · '+material.depthKm.toFixed(1)+' km geological depth':'')+(!fine?' · surface water '+water:'')+(snow?' · snow '+snow:'')+'</p>'+
   (waterRows?'<dl class="terrain-water-readout">'+waterRows+'</dl>':'')+winter+soil+(s.fineEarth?.[q+','+r]?.subclassFoldUntil>s.time?'<p>Creased ground · temporarily locked</p>':'')+(fieldGrave?'<p>Collapsed field grave '+button('Clear grave',{act:'clearFieldGrave',id:fieldGrave.id})+'</p>':'')+
   (proceduralClassUnlocked(p,'cls-rooftop-laundry-runner')?'<p>'+button('Build line from here (2 wood, 2 fiber)',{act:'lineZipBuild',x,y})+'</p>':'')+ropes.map(t=>'<p>Rope line '+(t.canRide?button('Travel line',{act:'lineZipTravel',id:t.id}):'')+(t.canRemove?button('Remove line',{act:'lineZipRemove',id:t.id}):'')+(t.canConsent?button(t.consented?'Revoke carry consent':'Allow owner to carry me',{act:'lineZipConsent',id:t.id,enabled:!t.consented}):'')+'</p>').join('')+
   (s.fineEarth?.[hexKey(q,r)]?.subclassShore&&Number.isFinite(p.excavationZ)?'<p>Timber ceiling shoring '+button('Dismantle your shoring',{act:'removeShoring',x,y})+'</p>':'')+
   (p.subclassWallClinging?'<p>'+button('Release wall grip',{act:'updraftRelease'})+'</p>':'')+
   collapses.map(t=>'<p>'+button(t.canSignal?'Signal collapse now':'Clear fallen rubble',{act:t.canSignal?'signalCollapse':'clearCollapseRubble',id:t.id})+'</p>').join('')+
   (margin?'<details open><summary>Margin custody (one item)</summary>'+(margin.item?'<p>'+esc(display(margin.item))+' '+button('Retrieve item',{act:'marginRetrieve'})+'</p>':margin.choices.map(item=>button('Store '+display(item),{act:'marginStoreItem',item})).join(' '))+'</details>':'')+
   (Array.isArray(s.subclassHookRows)?s.subclassHookRows:realmGrappleHookView(s,p)).map(t=>'<p>'+button((t.consented?'Revoke hook rescue consent for ':'Allow hook rescue by ')+(t.name??'ally'),{act:'grappleHookConsent',targetRole:t.role,enabled:!t.consented})+'</p>').join('')+
   (Array.isArray(s.subclassGridFlankRows)?s.subclassGridFlankRows:realmGridFlankView(s,p)).map(t=>'<p>'+button(t.kind==='swapConsent'?(t.consented?'Revoke Grid swap consent for ':'Allow Grid swap by ')+(t.name??'ally'):t.active?'Cancel your flank route':'Accept '+(t.name??'ally')+'’s Grid flank',{act:t.kind==='swapConsent'?'gridSwapConsent':t.active?'gridFlankCancel':'gridFlankAccept',casterRole:t.role,enabled:!t.consented})+'</p>').join('')+
   (Array.isArray(s.subclassFoldRows)?s.subclassFoldRows:realmFoldConsentView(s,p)).map(t=>'<p>'+button((t.consented?'Revoke fold consent for ':'Allow Fold Space pull by ')+(t.name??'ally'),{act:'foldConsent',targetRole:t.role,enabled:!t.consented})+'</p>').join('')+
   (Array.isArray(s.subclassRedrawRows)?s.subclassRedrawRows:realmRedrawConsentView(s,p)).map(t=>'<p>'+button((t.consented?'Revoke ':'Allow ')+'Redraw '+t.mode+' by '+(t.name??'ally'),{act:'redrawConsent',mode:t.mode,targetRole:t.role,enabled:!t.consented})+'</p>').join('')+
   (learnedInspectAbility(p,'cls-the-cartographer-10',['W'],'spell')?'<p>'+button('Record party positions',{act:'redrawMark'})+((s.subclassRedrawRecordView??realmRedrawRecordView(s,p))?' · position record active':'')+'</p>':'')+
   '<p class="dim">Hold Shift and left click to mine ahead with a pickaxe or dig the hovered hex with a shovel. Equip dry dirt, wet dirt or water in your pack and click or tap to pour ahead once per second.</p>'+
   (tier?'<p>'+esc(tier==='foot'?'Worn footpath':display(tier)+' road')+'</p>':'')+
   (material.type==='road'?'<p>Compacted road. Workers move faster here. Excavate the whole worked layer with a shovel to remove it.</p>':'')+
   (activeEarthTool(p)==='shovel'&&!snowCover?.units?' '+(material.type==='road'?
    button('Dig up road',{act:'earthField',mode:'shovel',x,y}):button('Work road hex',{act:'earthField',mode:'road',x,y})):'')+
   (ice?.ice&&ice.mass>0?'<p>'+button('Lift ice block',{act:'carryIceBlock',x:ice.x,y:ice.y})+'</p>':'')+
   (p.soilRootBall?'<p>'+button('Replant carried plant',{act:'replantRootBall',x,y})+'</p>':'')+
   button('Place stone (10)',edit('stone'))+' '+button('Flatten ground',edit('flatten'))+
   (matchMedia('(any-pointer: coarse)').matches||padOwnsCursor?(activeEarthTool(p)==='shovel'?' '+button('Dig selected hex',{act:'earthField',mode:'shovel',x,y}):
     activeEarthTool(p)==='pick'?' '+button('Mine ahead',{act:'earthField',mode:'pick'}):
     isEarthBucket(activeEarthTool(p))?' '+button('Pour bucket ahead',{act:'earthField',mode:activeEarthTool(p)}):''):'');
 }
 if(which==='site')out=sitePane(context);
 if(which==='parley'){
  const t=Object.values(s.director?.towns??{}).find(x=>x.flag===context);
  out=localTown(context,t);
 }
 if(which==='requisition')out=requisitionPanel(s.people[context],p);
 if(which==='resident'){
  const n=s.people[context],qs=Object.values(p.quests).filter(q=>q.person===context);
  const treatment=bandageTreatment(p,n);
  out=localResident(n,qs,p)+(treatment?interactionBoard(interactionGroup('Care',treatment)): '')+(!dialogContext.page?perspectiveConversation(perspectiveView(),n,{button}):'');
 }
 if(which==='node'&&context.kind==='ice'){
  out='<p>Lift this whole block with one free hand. Face the destination hex and use Attack or the Field Menu to set it down. It melts into water when the weather warms.</p>'+
   button('Lift ice block',{act:'carryIceBlock',x:context.x,y:context.y});
 }else if(which==='node'&&context.kind==='woodland'){
  const row=resourceForInstance(s,context.id);
  out=row?'<p>'+esc(row.label)+' · '+row.amount+' / '+row.cap+' available.</p><p>Gather one '+esc(display(row.item).toLowerCase())+' at a time. The plant replenishes naturally.</p>'+button('Gather '+display(row.item),{act:'gather',target:context.id}):'<p>This plant has been harvested. Return after it grows back.</p>';
 }else if(which==='node'){
  const x=Math.floor(context.x),y=Math.floor(context.y),kind=context.kind==='grass'?'grass':nodeAt(s,x,y),stock=context.kind==='grass'?resourceForInstance(s,context.id):resourceNodeAt(s,x,y);
  const name=kind&&kind!=='clear'?kind:context.kind;
  const stagedBush=s.settlementGen>=3&&kind==='bush'&&stock?.food!==undefined&&stock?.fiber!==undefined;
  const quantity=stagedBush?' · '+stock.amount+' / '+stock.cap+' available ('+stock.food+' food, '+stock.fiber+' fiber)':
   (timberKind(name)||['bush','stone','grass'].includes(name))&&stock?.cap>0?' · '+stock.amount+' / '+stock.cap+' available':
   ['water','spring'].includes(name)?' · '+waterAt(s,x,y)+(stock?.kind==='spring'&&stock.cap>0?' / '+stock.cap:'')+' available':'';
  const plant=REALM_FLORA[stock?.species],region=REALM_BIOMES[realmBiomeAt(s,x,y)];
  out='<p>'+esc((['tree','bush','sapling'].includes(name)?plant?.name??display(name):display(name))+quantity)+'. '+(kind==='stump'?
   'Leave it to grow a tree again, or gather one unit of wood at a time to uproot it. The first cut stops regrowth.':
   kind==='deadStump'?'This stump will not regrow. Gather the remaining wood to clear the ground.':
   kind==='deadTree'?'Harvest the dead wood. A dead stump will remain.':
   kind==='fallenTree'?'Harvest the loose wood. The fallen tree disappears when depleted.':
   kind==='sapling'?'A young tree. Leave it to grow, or left-click it to clear the tile.':
   kind==='grass'?'Gather 1 fiber by hand. Taking the last fiber clears the clump.':
   stagedBush?'Left-click for food first, then fiber. The bush disappears when stripped.':
   'Walk within reach and left-click this tile to gather one unit.')+'</p>'+
   (s.fineSoilVersion===1&&['tree','sapling','grass','bush'].includes(name)&&stock?'<p>Plant vigor: '+Math.round(100*soilHealthAt(s,stock.x??context.x,stock.y??context.y))+'%.</p>'+button('Pack up plant',{act:'packPlant',x:stock.x??context.x,y:stock.y??context.y,...(stock.grassSlot!=null?{slot:stock.grassSlot}:{})})+' ':'')+
   (region?'<p class="dim">'+esc(region.name+(plant?.fruit?' · Forage: '+display(plant.fruit):''))+'</p>':'')+
   (!stagedBush&&kind==='bush'&&stock?.amount>0?button('Gather 1 fiber',{act:'gather',target:context.id,mode:'fiber'})+' '+
    button('Gather 1 seed',{act:'gather',target:context.id,mode:'seed'}):'');
 }
 if(which==='ballista')out=s.ballistae?.[context]?.unclaimed?'<p>This ballista has no owner.</p>'+button('Claim ballista',{act:'ballista',id:context,mode:'claim'}):
  '<p>Stand beside it, face the target, toggle aim, and press Space. Uses bolts.</p>'+button('Toggle aim',{act:'ballista',id:context})+' '+button('Pack up',{act:'ballista',id:context,mode:'pack'});
 if(which==='furniture'){
  out=furnitureUsePanel(context);
  if(!context?.inside&&['furn_lanternPost','furn_standingTorch'].includes(context?.item)&&proceduralClassUnlocked(p,'cls-salt-marsh-ferryman')){
   const registered=(Array.isArray(s.subclassLanternBeaconRows)?s.subclassLanternBeaconRows:realmLanternBeaconView(s,p)).find(r=>r.id===context.id);
   out+='<p>'+button(registered?'Unregister lantern beacon':'Register lit lantern beacon',{act:'registerLanternBeacon',id:context.id,enabled:!registered})+'</p>';
  }
  if(s.husbandry?.version===1&&context?.item==='furn_feedTrough'){
   const q=livestockTrough(s,context.id);
   out='<h3>Livestock trough</h3><p>Food: '+(q?.food??0)+' / '+TROUGH_CAP+' / Water: '+(q?.water??0)+' / '+TROUGH_CAP+'</p>'+
    '<p>Hold Food or a bucket of Water and use the trough to fill it.</p>'+out;
  }
 }
 if(which==='corpse'&&!isRtsRules()&&corpse?.warPlanPapers?.length)out+=corpse.warPlanPapers.map(id=>button('Recover sealed battle plan',{act:'warPlanLoot',id,pile:corpse.id})).join(' ');
 const objects=['building','furniture'].includes(which)&&(/\bdata-object-preview=/.test(out)||out.includes('data-gear-change="gearKind"'));
 shell.classList.toggle('object-studio-sheet',objects);
 const earlierStudy=objects?h.querySelector('.object-study'):null;
 if(objects)out=objectStudioMarkup(out);
 if(which==='pack')out='<div class="character-inventory" data-realm-live-stock="pack"><div class="character-cargo">'+out+'</div>'+inventoryDoll(p)+'</div>';
 const exchange=dialogContext.conversation;
 const dialogue=exchange?'<aside class="service-conversation" aria-live="polite"><p><b>You:</b> '+esc(exchange.ask)+'</p>'+
  '<p><b>'+esc(exchange.speaker)+':</b> '+esc(exchange.reply)+'</p></aside>':'';
 const result=dialogContext.line&&!exchange?'<p class="dialog-result'+(dialogContext.error?' error':'')+'" role="status">'+esc(dialogContext.line)+'</p>':'';
 const interactionResult=['resident','social','warAdvisor','parley','rescue','warPolicy','fieldCampEntry','fieldCampPolicy','warChallenge','requisition','posthouse'].includes(which);
 const markup=dialogue+(interactionResult?result+out:out+result);
 if(h.dataset.rendered!==markup||!panelFrame?.ready)replacePanelMarkup(()=>renderSheetMarkup(h,markup,keepDrafts));
 if(which==='special'){
  const board=h.querySelector('[data-special-board]');
  if(board){
   const recenter=dialogContext.specialCenterRequested;
   if(board!==oldSpecialBoard||recenter){
    const same=oldSpecialBoard?.dataset.specialBoard===board.dataset.specialBoard;
    let pos=recenter&&typeof recenter==='object'?recenter:!recenter&&same&&oldSpecialCenter&&Number.isFinite(oldSpecialCenter.x+oldSpecialCenter.y)?oldSpecialCenter:{x:0,y:0};
    if(pos.id){const n=Array.from(board.querySelectorAll('.special-radial-node')).find(el=>el.dataset.id===pos.id);pos=n?{x:Number(n.dataset.nodeX),y:Number(n.dataset.nodeY)}:{x:0,y:0};}
    const scale=Number(board.dataset.scale),ox=Number(board.dataset.ox),oy=Number(board.dataset.oy);
    board.scrollLeft=ox+pos.x*scale-(pos.px??board.clientWidth/2);
    board.scrollTop=oy+pos.y*scale-(pos.py??board.clientHeight/2);
    delete dialogContext.specialCenterRequested;
   }
  }
 }
 const freshStudy=objects?h.querySelector('.object-study'):null;
 const redrawn=!!freshStudy&&freshStudy!==earlierStudy;
 // Keep the actual canvas on a passive refresh rather than flashing blank.
 if(redrawn&&earlierStudy)freshStudy.replaceWith(earlierStudy);
 objectStudio.sync(dialogContext,redrawn);
 if(which==='build'||which==='crafting'||which==='corpse')paintCatalogPreviews(h);
 itemPopups.sync(dialogContext,(['pack','crafting','physicalPack','corpse','build','spellbook','quests'].includes(which)||!!$('body').querySelector('[data-bucket-owner]')));
 const avatar=which==='pack'?h.querySelector('[data-paper-avatar]'):which==='corpse'?h.querySelector('[data-loot-owner=player] [data-paper-avatar]'):null;
 const remains=which==='corpse'?h.querySelector('[data-loot-owner=corpse] [data-paper-avatar]'):null;
 if(remains&&corpse&&!corpsePortraits.has(remains)){
  corpsePortraits.add(remains);
  const id=corpse.corpse?.actorId;
  drawRemainsPortrait(remains,corpse,s.seed,id?s.people?.[id]??s.foes?.[id]:null);
 }
 if(avatar&&avatar!==paintedInventoryAvatar){paintedInventoryAvatar=avatar;drawInventoryPortrait(avatar,p,realmPackPose(s,p),s.seed);}
 else if(!avatar)paintedInventoryAvatar=null;
 if(which==='help')updatePerformanceReadout();
 if(which==='gameOptions'&&dialogContext.ruleFilter)filterGameOptions();
}
$('body').addEventListener('submit',async e=>{
 if(e.target.id!=='fixtureWrite')return;
 e.preventDefault();
 const here=dialogContext;if(here?.which!=='furniture')return;
 const form=e.target,draft=form.elements.note.value,submit=form.querySelector('button');
 submit.disabled=true;
 try{
  const ok=await action({action:'furnitureUse',id:here.context.id,building:here.context.inside??undefined,mode:'write',text:draft});
  if(ok&&dialogContext===here)body();
 }finally{if(submit.isConnected)submit.disabled=false;}
});
$('body').addEventListener('toggle',e=>{
 if(e.target.hasAttribute?.('data-carry-breakdown')&&dialogContext?.which==='pack'&&e.target.isConnected)dialogContext.weightBreakdownOpen=e.target.open;
 if(e.target.hasAttribute?.('data-furniture-panel')&&dialogContext?.which==='building'&&e.target.isConnected)dialogContext.furnitureOpen=e.target.open;
 const cargo=e.target.dataset?.cartSection;
 if(cargo&&dialogContext?.which==='bodyCart'&&e.target.isConnected)(dialogContext.cargoDetails??={})[cargo]=e.target.open;
 const member=e.target.dataset?.factionMember;
 if(member&&dialogContext?.which==='social'&&e.target.isConnected)(dialogContext.factionMemberTabs??={})[member]=e.target.open;
 const group=e.target.dataset?.familyGroup;
 if(group!==undefined&&['familyTree','fallen','soulSuccession'].includes(dialogContext?.which)){
  (dialogContext.familyGroups??={})[group]=e.target.open;
 }
},true);
function updateRecipeSearch(e){
 const field=e.target,which=dialogContext?.which;
 if(which!=='crafting'||field.id!=='recipeSearch'||e.isComposing||dialogContext.craftSearch===field.value)return;
 const selection=[field.selectionStart,field.selectionEnd,field.selectionDirection];
 dialogContext.craftSearch=field.value.slice(0,90);dialogContext.craftPage=0;delete dialogContext.craftRecipe;body();
 const next=$('recipeSearch');
 next?.focus({preventScroll:true});
 if(next&&selection[0]!==null)next.setSelectionRange(...selection);
}
function filterWorkshopRecipes(root){
 const field=root?.querySelector('[data-workshop-search]'),filter=root?.querySelector('[data-workshop-only]');
 if(!field||!filter)return;
 const terms=field.value.slice(0,90).toLocaleLowerCase().trim().split(/\s+/).filter(Boolean);
 let count=0,all=0;
 for(const row of root.querySelectorAll('[data-workshop-recipe]')){
  all++;row.hidden=(filter.checked&&row.dataset.workshopReadyNow!=='true')||!terms.every(v=>row.dataset.workshopRecipe.includes(v));
  if(!row.hidden)count++;
 }
 const label=root.querySelector('[data-workshop-count]');if(label)label.textContent=count+' / '+all+' recipes';
}
function updateWorkshopSearch(e){
 if(!dialogContext||e.isComposing||!e.target.matches('[data-workshop-search],[data-workshop-only]'))return;
 const root=e.target.closest('[data-craft-workshop]');if(!root)return;
 dialogContext.workshopSearch=root.querySelector('[data-workshop-search]').value.slice(0,90);
 dialogContext.workshopOnly=root.querySelector('[data-workshop-only]').checked;
 filterWorkshopRecipes(root);
}
$('body').addEventListener('input',updateWorkshopSearch);
$('body').addEventListener('compositionend',updateWorkshopSearch);
$('body').addEventListener('change',updateWorkshopSearch);
$('body').addEventListener('input',updateRecipeSearch);
$('body').addEventListener('compositionend',updateRecipeSearch);
$('body').addEventListener('change',async e=>{
 if(dialogContext?.which==='crafting'&&['recipeCategory','recipeStation','recipeOnly'].includes(e.target.id)){
  if(e.target.id==='recipeCategory'){
   dialogContext.craftCategory=e.target.value;
  }else if(e.target.id==='recipeStation')dialogContext.craftStation=e.target.value;
  else dialogContext.craftOnly=e.target.checked;
  dialogContext.craftPage=0;delete dialogContext.craftRecipe;
  body();
  markPacksViewed();
  return;
 }
 if(e.target.matches('select[data-special-jump]')&&dialogContext?.which==='special'){
  const id=e.target.value;if(!id)return;
  const node=$('body').querySelectorAll('[data-act=specialInspect]');
  const target=Array.from(node).find(el=>el.dataset.id===id);
  if(target){
   dialogContext.specialNode=id;
   dialogContext.specialCenterRequested={x:Number(target.dataset.nodeX),y:Number(target.dataset.nodeY)};
   body();
  }
  e.target.value='';return;
 }
 if(e.target.matches('select[data-bandage-picker]')&&dialogContext){dialogContext.bandageItem=e.target.value;return;}
 const instant=e.target.closest('input[data-treatment-toggle]');
 if(instant&&dialogContext?.which==='special'){
  const opened=dialogContext,enabled=instant.checked;
  instant.disabled=true;
  try{if(!await action({action:'specialToggle',id:instant.dataset.treatmentToggle,enabled})&&instant.isConnected)instant.checked=!enabled;}
  finally{
   if(instant.isConnected)instant.disabled=false;
   if(opened===dialogContext){body();$('body').querySelector('input[data-treatment-toggle]')?.focus({preventScroll:true});}
  }
  return;
 }

 const office=e.target.closest('select[data-war-office]');
 if(office&&dialogContext?.which==='social'){
  const here=dialogContext;
  const target=Number(office.dataset.factionSeat),key=office.dataset.warOffice,value=office.value;
  (here.factionMemberTabs??={})[office.closest('[data-faction-member]')?.dataset.factionMember??target]=true;
  office.disabled=true;
  try{await action({action:'warFactionOffice',target,[key]:value||null});}
  finally{if(office.isConnected)office.disabled=false;if(here===dialogContext)body();}
  return;
 }
 const box=e.target.closest('input[data-faction-seat][data-faction-permission]');
 if(!box||dialogContext?.which!=='social'||dialogContext.factionBusy)return;
 const here=dialogContext;
 (here.factionMemberTabs??={})[box.closest('[data-faction-member]')?.dataset.factionMember??box.dataset.factionSeat]=true;
 const controls=[...$('body').querySelectorAll('input[data-faction-permission]')],enabled=box.checked;
 for(const c of controls)c.disabled=true;here.factionBusy=true;
 try{const ok=await action({action:'socialFactionPermission',target:box.dataset.factionSeat.startsWith('member:')?box.dataset.factionSeat:Number(box.dataset.factionSeat),permission:box.dataset.factionPermission,enabled});
  if(!ok&&box.isConnected)box.checked=!enabled;
 }finally{here.factionBusy=false;for(const c of controls)if(c.isConnected)c.disabled=false;if(dialogContext===here)body();}
});
 // The graph is its own pan/zoom surface. Gesture coordinates are kept on
 // the persistent sheet body so a zoom redraw can safely replace the canvas.
 const currentSpecialBoard=()=>dialogContext?.which==='special'?$('body').querySelector('[data-special-board]'):null;
 function specialZoomAt(board,factor,fromX,fromY,toX=fromX,toY=fromY){
  if(!board||dialogContext?.which!=='special'||dialogContext.specialBusy)return;
  const box=board.getBoundingClientRect(),z=Number(board.dataset.scale),newZoom=specialZoom(z*factor);
  const x=(board.scrollLeft+fromX-box.left-Number(board.dataset.ox))/z,y=(board.scrollTop+fromY-box.top-Number(board.dataset.oy))/z;
  if(Math.abs(newZoom-z)<.0001){board.scrollLeft+=fromX-toX;board.scrollTop+=fromY-toY;return;}
  dialogContext.specialZoom=newZoom;
  dialogContext.specialCenterRequested={x,y,px:toX-box.left,py:toY-box.top};
  const focused=document.activeElement,focusAct=focused?.dataset?.act,focusId=focused?.dataset?.id,focusDelta=focused?.dataset?.delta,wasBoard=focused===board;
  body();
  if(wasBoard)currentSpecialBoard()?.focus({preventScroll:true});
  else if(focusAct)Array.from($('body').querySelectorAll('[data-act]')).find(el=>el.dataset.act===focusAct&&el.dataset.id===focusId&&el.dataset.delta===focusDelta)?.focus({preventScroll:true});
 }
 function specialZoomCenter(factor){
  const board=currentSpecialBoard();if(!board)return;
  const box=board.getBoundingClientRect();specialZoomAt(board,factor,box.left+board.clientWidth/2,box.top+board.clientHeight/2);
 }
 let radialWheel=null;
 $('body').addEventListener('wheel',e=>{
  const board=e.target.closest?.('.radial-viewport');if(!board||dialogContext?.which!=='special')return;
  e.preventDefault();e.stopPropagation();
  const delta=e.deltaY*(e.deltaMode===1?16:e.deltaMode===2?120:1);
  if(!delta)return;
  if(radialWheel&&radialWheel.scope===dialogContext){radialWheel.delta+=delta;radialWheel.x=e.clientX;radialWheel.y=e.clientY;return;}
  const work=radialWheel={scope:dialogContext,delta,x:e.clientX,y:e.clientY};
  requestAnimationFrame(()=>{if(radialWheel!==work)return;radialWheel=null;if(work.scope===dialogContext)specialZoomAt(currentSpecialBoard(),Math.exp(-Math.max(-240,Math.min(240,work.delta))*.003),work.x,work.y);});
 },{passive:false});
 let radialGesture=null,radialClickBlockedUntil=0;
 const captureRadial=id=>{try{$('body').setPointerCapture(id);}catch{}};
 const radialPair=points=>{const [p,q]=[...points.values()];return {distance:Math.max(1,Math.hypot(p.x-q.x,p.y-q.y)),x:(p.x+q.x)/2,y:(p.y+q.y)/2};};
 $('body').addEventListener('pointerdown',e=>{
  const board=e.target.closest?.('.radial-viewport');if(!board||e.button!==0||dialogContext?.which!=='special')return;
  if(!radialGesture||radialGesture.scope!==dialogContext)radialGesture={scope:dialogContext,points:new Map(),moved:false,last:0};
  const g=radialGesture;if(g.points.size>=2)return;
  g.points.set(e.pointerId,{x:e.clientX,y:e.clientY,originX:e.clientX,originY:e.clientY,left:board.scrollLeft,top:board.scrollTop});
  if(g.points.size===2){g.moved=true;g.pair=radialPair(g.points);for(const id of g.points.keys())captureRadial(id);e.preventDefault();}
 });
 $('body').addEventListener('pointermove',e=>{
  const g=radialGesture,p=g?.points.get(e.pointerId),board=currentSpecialBoard();
  if(!p||!board||g.scope!==dialogContext)return;
  p.x=e.clientX;p.y=e.clientY;
  if(g.points.size===2){
   const next=radialPair(g.points),last=g.pair??next,now=performance.now();
   if(now-g.last>=28){specialZoomAt(board,next.distance/last.distance,last.x,last.y,next.x,next.y);g.pair=next;g.last=now;}
   g.moved=true;e.preventDefault();return;
  }
  if(!g.moved&&Math.hypot(p.x-p.originX,p.y-p.originY)<5)return;
  if(!g.moved){g.moved=true;captureRadial(e.pointerId);}
  board.classList.add('dragging');board.scrollLeft=p.left+p.originX-p.x;board.scrollTop=p.top+p.originY-p.y;e.preventDefault();
 });
 function endRadialGesture(e){
  const g=radialGesture;if(!g?.points.has(e.pointerId))return;
  if(g.moved)radialClickBlockedUntil=performance.now()+250;
  g.points.delete(e.pointerId);
  const board=currentSpecialBoard();board?.classList.remove('dragging');
  if(g.points.size===1){const p=[...g.points.values()][0];Object.assign(p,{originX:p.x,originY:p.y,left:board?.scrollLeft??0,top:board?.scrollTop??0});}
  else if(!g.points.size)radialGesture=null;
 }
 $('body').addEventListener('pointerup',endRadialGesture);
 $('body').addEventListener('pointercancel',endRadialGesture);
 $('body').addEventListener('lostpointercapture',e=>{if(e.target===$('body'))endRadialGesture(e);});
 $('body').addEventListener('click',e=>{
  if(e.detail!==0&&performance.now()<radialClickBlockedUntil&&e.target.closest?.('.radial-viewport')){e.preventDefault();e.stopImmediatePropagation();}
 },true);
 installWarPostUI($('body'),{context:()=>dialogContext,action,rerender:body});
installRealmShop($('body'),{getSession:()=>dialogContext?.shop,redraw:body,checkout:a=>action(a)});
installCaravanOrder($('body'),{getOrder:()=>dialogContext?.orderDraft,price:(k,side,n)=>dialogContext?.orderPrice?.(k,side,n)??realmTradePrice(s,k,side)});
$('body').addEventListener('click',async e=>{
 const b=e.target.closest('[data-act]');if(!b)return;
 const {act,...a}=b.dataset;
 if(act==='areaSearchOpen'){open('areaSearch');return;}
 if(act==='areaSearchObject'&&dialogContext?.which==='areaSearch'){
  const row=realmAreaSearchView(s,me()).objects.find(o=>o.id===a.id&&o.kind===a.kind&&o.reachable);
  if(!row){interfaceError('That object is no longer available; move closer.',e);return;}
  const here=dialogContext;
  if(row.kind==='modular'){
   let reply;if(await action({action:'areaSearch',mode:'modular',id:row.id},true,r=>{reply=r;}))inventoryChanged(here);
   else interfaceError(reply?.message??'Could not pick up the item.',e);
  }else if(row.kind==='pile')open('groundPile',row.id);
  else if(s.drops[row.id]){await useTarget({...s.drops[row.id],sel:row.kind==='corpse'?'corpse':'drop',id:row.id});inventoryChanged(here);}
  return;
 }
 if(act==='boatAct'){b.disabled=true;try{const ok=await action({action:'boat',op:a.op,id:a.id,kind:a.kind,...(a.seat!==undefined?{seat:Number(a.seat)}:{})});if(ok){if(['assemble','carry','setDown','stand','seat','leave'].includes(a.op)){$('dialog').close();stopMotion();}else body();}}finally{if(b.isConnected)b.disabled=false;}return;}
 if(act==='perspectiveAction'){
  const here=dialogContext;
  const ok=await action({action:'perspective',...a});perspectiveCacheAt=-Infinity;
  if(ok&&a.op==='begin'){$('dialog').close();stopMotion();}
  else if(here===dialogContext)body();
  perspectiveHUD?.refresh();return;
 }
 if(act==='estateWill'){
  const recipient=a.target&&(Object.values(s.players).find(n=>n.id===a.target)??s.people[a.target]);
  if(!confirm(recipient?'Name '+(recipient.name??'this character')+' to receive your estate on permanent death?':'Clear your will? Your unassigned property will become neutral on permanent death.'))return;
  if(await action({action:'estateWill',target:a.target??null},false))body();
  return;
 }
 if(act==='estateClaimBanner'||act==='estateClaimProperty'||act==='warCaptureTown'||act==='warAppointGovernor'){
  const here=dialogContext;
  if(await action({action:act,id:a.id,...(a.person?{person:a.person==='vacant'?null:a.person}:{})},false)&&here===dialogContext)body();
  return;
 }
 if(act==='classApplySalve'||act==='classDrinkPotion'||act==='classThrowOrb'||act==='classDropLiveOrb'||act==='classRemovePin'){if(await action({action:act},false))body();return;}
 if(act==='holdAnimalItem'||act==='stowAnimalItem'){
  const source=act==='holdAnimalItem'?{container:a.container,item:a.item}:{slot:a.slot};
  const target=act==='holdAnimalItem'?{slot:a.slot}:{container:realmPackView(s,me())?.active??'pockets'};
  itemPopups.close();await equipInventorySlot(target,source,e);return;
 }
 if(act==='stowCarriedSlot'){
  const here=inventoryPane(b);itemPopups.close();
  const source={slot:a.slot,item:a.item,...(a.gear?{gear:a.gear}:{}),...(a.pack?{pack:a.pack}:{})};
  let reply;const ok=await action({action:'equipmentDrag',source,target:{container:'pockets'}},true,r=>{reply=r;});
  if(ok)inventoryChanged(here);else interfaceError(reply?.message??'No room in your pockets.',e);return;
 }
 if(act==='dropWornHand'){
  const source={slot:a.slot,item:a.item,...(a.gear?{gear:a.gear}:{}),...(a.pack?{pack:a.pack}:{})};
  const node=b.closest('[data-loot-owner]')??$('body');itemPopups.close();await dropWornHand(source,e,node);return;
 }
 if(act==='dropAnimalItem'){
  itemPopups.close();await action({action:'husbandry',op:'dropHand',hand:a.hand});if(dialogContext?.which==='pack')body(true);return;
 }
 if(act==='livestockZoneTrade'){await action({action:'livestockZoneTrade',id:a.id,enabled:a.enabled==='yes'});return;}
if(act==='livestockAction'){
  const scope=dialogContext,target=a.select==='yes'?b.closest('[data-farm-control]')?.querySelector('select')?.value:undefined;
  if(a.select==='yes'&&!target)return;
  if(a.ask==='yes'&&!window.confirm('Process this animal? It will permanently become materials.'))return;
  b.disabled=true;
  try{await action({action:'husbandry',op:a.op,id:a.id,good:a.good,qty:Number(a.qty),quote:a.quote,target});
   if(scope===dialogContext)body(true);
  }finally{if(b.isConnected)b.disabled=false;}
  return;
 }
 if(act==='buildGuideDecline'&&dialogContext?.which==='buildGuide'){pageTrail.length=0;hudSheet.close();return;}
 if(act==='buildGuideAccept'&&dialogContext?.which==='buildGuide'){
  const opened=dialogContext;if(opened.pending)return;opened.pending=true;b.disabled=true;
  try{if(await action({action:'acceptBuildGuide'})&&opened===dialogContext){
   if(mode==='solo')put(KEY,s);
   open('build',null,true);
  }}
  finally{opened.pending=false;if(b.isConnected)b.disabled=false;}return;
 }
 if(act==='quantityTransfer'){
  const here=dialogContext,group=b.closest('.inventory-quantity');
  if(!here||b.disabled||!group||here.quantityBusy)return;
  const input=group.querySelector('[data-transfer-amount]');
  let qty;
  if(a.quantity==='custom'){
   if(!input||!input.value||!input.checkValidity()){
    input?.focus({preventScroll:true});
    interfaceError(input?.value?(input.validationMessage||'Enter a valid amount.'):'Enter the amount to transfer first.',e);return;
   }
   qty=Number(input.value);
  }
  if(a.op==='holdAnimalItem'){
   const available=Math.min(999,Number(a.available)||1);
   const take=a.quantity==='one'?1:a.quantity==='half'?Math.max(1,Math.floor(available*.5)):a.quantity==='stack'?available:qty;
   itemPopups.close();await equipInventorySlot({slot:a.slot},{container:a.container,item:a.item,qty:take},e);return;
  }
  if(a.op==='bucketMove'){
   const available=Number(group.closest('[data-grid-stack-size]')?.dataset.gridStackSize);
   const amount=a.quantity==='one'?1:a.quantity==='half'?Math.max(1,Math.floor(available*.5)):a.quantity==='stack'?available:qty;
   const pane=realmWindows.elementFor(here)??$('body'),container=pane.querySelector('[data-bucket-owner=player]')?.dataset.bucketContainer;
   itemPopups.close();await moveBucketStack(here,{item:a.item,n:amount},a.mode==='take',container,e);return;
  }
  if(!['drop','deposit','withdraw','cartStore','cartTake','corpseLoot','give','carryPack','pickup'].includes(a.op))return;
  const stackSize=Number(group.closest('[data-grid-stack-size]')?.dataset.gridStackSize);
  const bounded=Number.isSafeInteger(stackSize)&&stackSize>0&&['half','stack'].includes(a.quantity);
  if(bounded)qty=a.quantity==='half'?Math.max(1,Math.floor(stackSize*.5)):stackSize;
  const request={action:a.op,quantity:bounded?'custom':a.quantity,item:a.item,...(qty?{qty}:null),
   ...(a.id?{id:a.id}:null),...(a.mode?{mode:a.mode}:null),...(a.other?{other:a.other}:null)};
  here.quantityBusy=true;b.disabled=true;
  try{
   const pending=await action(request,false,res=>{
    if(here===dialogContext&&here.which==='physicalPack'&&a.op==='carryPack'&&res?.ok&&res.pack)here.context=res.pack;
   });
   if(pending&&here===dialogContext)body(true);
  }finally{here.quantityBusy=false;if(b.isConnected)b.disabled=false;}
  return;
 }
 if(act==='backWeapon'||act==='shieldCraft'){
  const here=dialogContext;
  if(b.disabled)return;b.disabled=true;
  try{
   let reply=null;await action({action:act,...a},false,r=>{reply=r;});
   if(here!==dialogContext||!reply?.ok)return;
   here.bodyKitOpen=true;here.line=reply.message;here.error=false;
   if(act==='backWeapon'&&reply.ok&&a.mode==='remove'){
    here.packTab='equipment';(here.rpgFocus??={}).inventory=(reply.gear?'gear:'+reply.gear:'stack:'+(a.item??'quarterstaff'));
   }
   body();
  }finally{if(b.isConnected)b.disabled=false;}
  return;
 }
 if(act==='moveEquipmentToInventory'){
  if(a.source&&a.target&&(a.gear||a.pack))await equipInventorySlot({container:a.target},
   {container:a.source,...(a.gear?{gear:a.gear}:{pack:a.pack})},e);
  return;
 }
 if(act==='carryPack'){
  const here=dialogContext;
  if(b.disabled)return;b.disabled=true;
  try{
   let reply=null;
   await action({action:'carryPack',...a,...(a.qty?{qty:Number(a.qty)}:null)},false,res=>{reply=res;});
   if(dialogContext!==here||!reply?.ok)return;
   if(a.mode==='open'&&reply.pack){open('physicalPack',reply.pack);return;}
   if(here.which==='physicalPack'&&['drop','pickup'].includes(a.mode)){open('pack',null,true);selected=null;return;}
   if(here.which==='physicalPack'&&reply.pack)here.context=reply.pack;
   here.line=reply.message;here.error=false;body();
  } finally {if(b.isConnected)b.disabled=false;}
  return;
 }
 if(act==='rtsCommandGroup'){
  if(dialogContext?.which==='warAdvisor'&&RTS_SPOKEN_MENU.some(([name])=>name===a.group)){
   dialogContext.advisorCommandGroup=a.group;
   for(const node of $('body').querySelectorAll('[data-command-group]'))node.dataset.current=String(node.dataset.commandGroup===a.group);
   for(const node of $('body').querySelectorAll('[data-act=rtsCommandGroup]'))node.setAttribute('aria-pressed',String(node.dataset.group===a.group));
  }
  return;
 }
 if(act==='rtsAdvisorPage'){
  const ctx=dialogContext;if(ctx?.which!=='warAdvisor')return;
  const page=a.page;
  if(page==='home'||page==='escort'||page==='orders'){ctx.advisorPage=page;body(true);return;}
  const verb={campaign:'advisorCampaign',readiness:'advisorReadiness',post:'advisorPost',recall:'advisorRecall'}[page];
  if(!verb)return;
  const r=await rtsAction({action:'rtsCommand',op:verb,id:a.id});
  if(ctx!==dialogContext)return;
  if(r.ok&&page==='campaign'){ctx.advisorPage='campaign';ctx.musterSelection=[];body(true);}
  if(r.ok&&page==='readiness'){ctx.advisorPage=page;ctx.advisorReadiness=r.readiness;body(true);}
  if(!r.ok||page==='post'||page==='recall')hint(r.message);
  return;
 }
 if(act==='rtsMusterInvite'||act==='rtsMusterStart'){
  const ids=dialogContext?.musterSelection??[...$('body').querySelectorAll('input[name=inviteCaptain]:checked')].map(e=>e.value);
  const r=await rtsAction({action:'rtsCommand',op:act==='rtsMusterInvite'?'musterInvite':'musterStart',id:a.id,ids});
  if(r.ok)body(true);hint(r.message);return;
 }
 if(act==='rtsAppoint'){const r=await rtsAction({action:'rtsCommand',op:'appoint',id:a.id});if(r.ok){endTalk();open('warAdvisor',a.id,true);}return;}
 if(act==='rtsEnter'){await enterRtsMode(a.id);return;}
 if(act==='rtsSpeak'){await speakRtsShortcut(a.line,a.map==='1');return;}
 if(act==='jailUnlock'){await action({action:'jailUnlock',id:a.id,cell:Number(a.cell)});body();return;}
 if(act==='warOpenPost')return open('posthouse',a.id??null);
 if(act==='warPostBackToPack')return open('pack',null,true);
 if(act==='warPostUseNote'){
  const reply=await warAction({action:'warPostNote',id:a.id});
  if(reply.ok&&reply.postalNote)open('postalNote',reply.postalNote);
  return;
 }
 if(act==='warPostPickNote'&&dialogContext?.which==='posthouse'){
  dialogContext.warPostDraft={id:a.id,to:'',request:[],meeting:'',text:'',reply:'',location:''};body();return;
 }
 if(act==='warPostIntroduce'||act==='warPostDiscard'){
  if(await action({action:act,id:a.id})&&dialogContext)body();return;
 }
 if(act==='warTrapperOrder'){
  if(dialogContext?.which!=='resident'||talkSession!==a.id)return;
  const ok=await action({action:'dialogue',id:a.id,choice:'warTrapperOrder',order:a.order,size:a.size});
  if(ok&&a.order==='setup'&&talkSession===a.id)$('dialog').close();
  else if(dialogContext)body();
  return;
 }
 if(act==='magicLessonAction'){
  const here=dialogContext,ok=await action({action:'magicLesson',op:a.op,teacher:a.teacher,lesson:a.lesson,id:a.id});
  if(ok&&['study','test'].includes(a.op)&&dialogContext===here){$('dialog').close();canvas.focus({preventScroll:true});}
  else if(dialogContext===here&&here)body();
  return;
 }
 if(act==='settlementWatch'){
  const here=dialogContext;
  const r=await warAction({action:'settlementDefenseRead',id:a.id});
  if(r.ok&&r.settlementDefense&&dialogContext===here){here.page='settlementWatch';here.settlementWatch=r.settlementDefense;body();}
  return;
 }
 if(act==='campStaffApply'){
  const here=dialogContext,captain=b.closest('[data-camp-staff]')?.querySelector('select')?.value;
  if(captain==null||here?.which!=='fieldCampStaff')return;
  const r=await rtsAction({action:'rtsCommand',op:'campAssign',position:a.position,id:captain||null});
  if(r.ok&&dialogContext===here)body();
  return;
 }
 if(act==='registerLanternBeacon'){if(await action({action:act,id:a.id,enabled:a.enabled==='true'}))body();return;}
 if(act==='marginRetrieve'||act==='marginStoreItem'){if(await action({action:act,item:a.item}))body();return;}
 if(act==='redrawConsent'||act==='redrawMark'){if(await action(act==='redrawMark'?{action:act}:{action:act,mode:a.mode,targetRole:Number(a.targetrole??a.targetRole),enabled:a.enabled==='true'}))body();return;}
 if(act==='removeShoring'){if(await action({action:act,x:Number(a.x),y:Number(a.y)}))body();return;}
 if(act==='signalCollapse'||act==='clearCollapseRubble'){if(await action({action:act,id:a.id}))body();return;}
 if(act==='gridFlankAccept'||act==='gridFlankCancel'||act==='gridSwapConsent'){if(await action({action:act,casterRole:Number(a.casterrole??a.casterRole),enabled:a.enabled==='true'}))body();return;}
 if(act==='grappleHookConsent'||act==='foldConsent'){if(await action({action:act,targetRole:Number(a.targetrole??a.targetRole),enabled:a.enabled==='true'}))body();return;}
 if(act==='warOpenPlan'&&a.id)return openWarPlan(a.id);
 if(act==='warInspectMap'&&isRtsRules())return hint('Speak to your War advisor to enter Command mode.');
 if(act==='warInspectMap'){
  const r=await warAction({action:'furnitureUse',id:a.id,building:a.building||undefined,mode:'inspectCampaignMap'});
  if(r.warPlan)open('battlePlan',r.warPlan);
  return;
 }
 if(act==='warPostRead'||act==='warPostCaptain'){
  if(act==='warPostCaptain'&&warControls()?.watch){const q=warPostData()?.companies?.find(c=>c.id===a.id),n=s.people?.[q?.captain];if(n)return speakWarShortcut(n.name+': '+(a.mode==='home'?'Go home':'Form up'));}
  const ok=await action({action:act,id:a.id,...(act==='warPostRead'?{accept:a.mode==='accept'||a.accept==='true'||a.accept==='yes'}:{mode:a.mode})});if(ok)body();return;
 }
 if(act==='fieldCampEntryRequest'){
  if(await action({action:act,id:a.id,reason:a.reason})&&dialogContext?.which==='fieldCampEntry')$('dialog').close();
  return;
 }
 if(act==='warSpeak'){
  const ok=await speakWarShortcut(a.line);
  if(ok&&dialogContext?.which==='warChallenge')$('dialog').close();
  return;
 }
 if(act.startsWith('war')){
  const payload={action:act,...a};
  if(a.quantity)payload.quantity=Number(a.quantity);
  const ok=await action(payload);
  if(ok&&act==='warPlanMuster')$('dialog').close();else if(ok&&dialogContext)body();
  return;
 }
 if(act==='bandageCraft'||act==='bandageHeal'){
  const here=dialogContext,c=b.closest('.bandage-treatment')?.querySelector('select[data-bandage-picker]');
  const payload={action:act,item:c?.value??a.item};
  if(a.targetrole)payload.targetRole=Number(a.targetrole);
  if(a.targetperson)payload.targetPerson=a.targetperson;
  b.disabled=true;
  try{
   if(await action(payload)&&here===dialogContext){
    if(me().bandageChannel)$('dialog').close();else body();
   }
  }finally{if(b.isConnected)b.disabled=false;}
  return;
 }
 if(['rescueHeal' ,'rescueGive','rescueCarry','rescueDrop','rescueBed'].includes(act)){
  const here=dialogContext,seat=Number(a.target),peer=s.players[seat];
  if(act==='rescueHeal'&&!peer?.rescue)return;
  const payload=act==='rescueHeal'?{action:'spell',spell:'heal',target:peer.id}:
   {action:act,...(a.target?{targetRole:seat}:{}),...(a.item?{item:a.item}:{})};
  b.disabled=true;
  try{
   const ok=await action(payload);
   if(ok&&here===dialogContext){
    if(act==='rescueCarry'||act==='rescueBed'||act==='rescueDrop'){$('dialog').close();selected=null;hud();}
    else body();
   }
  }finally{if(b.isConnected)b.disabled=false;}
  return;
 }
 if(act==='portableLight'){
  const here=dialogContext;b.disabled=true;
  try{if(await action({action:act,item:a.item,mode:a.mode})&&dialogContext===here)body();}
  finally{if(b.isConnected)b.disabled=false;}
  return;
 }
 if(act==='furnitureStart'){
  if(!mode||!(me().pack[a.item]>0)||!Object.hasOwn(FURNITURE_ITEMS,a.item))return;
  const room=s.buildings[me().inside];
  if(room&&!canFurnishRoom(s,me(),room)){interfaceError('Claim this building before furnishing it, or step outdoors.',e);return;}
  if(FURNITURE_ITEMS[a.item].portableOnly)return;
  if(!room&&FURNITURE_ITEMS[a.item].wallOnly){interfaceError('Step into a claimed room to mount this sconce.',e);return;}
  if(room&&FURNITURE_ITEMS[a.item]?.outdoorOnly){interfaceError('Place that town prop outdoors.',e);return;}
  cursor=null;placementPreview=null;placing={type:'furniture',item:a.item,angle:0};rotatingPlacement=null;
  $('dialog').close();canvas.focus({preventScroll:true});
  hint(FURNITURE_ITEMS[a.item].wallOnly?'Choose a solid wall away from the doorway.':'Aim or tap to position. Page Up / Down changes height; arrows nudge, R rotates.');
  return;
 }
 if(act==='furnitureOpen'){
  return open('furniture',{id:a.id,inside:a.building||null});
 }
 if(act==='openPackCraft'){
  const here={station:a.station,id:a.id,inside:a.inside||null};
  if(!['fixture','building'].includes(here.station)||tooFarFromWorldSheet({which:'packStation',context:here}))return;
  characterStation={session:thoughtSession,station:here};return openCrafting('packs');
 }
 if(act==='packRecipeGuide')return openCrafting('packs');
 if(act==='furnitureCatalog')return openCrafting(a.filter==='lighting'?'lighting':'furniture');
 if(act==='furnitureForge'){dialogContext.fixtureForge=!dialogContext.fixtureForge;dialogContext.gearTab='parts';body();return;}
 if(act==='packBodyCart'){
  b.disabled=true;try{if(await action({action:act,id:a.id})){selected=null;$('dialog').close();}}
  finally{if(b.isConnected)b.disabled=false;}return;
 }
 if(act==='adventureAct'){
  const here=dialogContext;b.disabled=true;try{await action({action:'adventure',op:a.op,id:a.id,inn:a.inn||undefined,worker:a.worker||undefined});adventureCache=null;if(dialogContext===here)body();}finally{if(b.isConnected)b.disabled=false;}return;
 }
 if(act==='furnitureUse'){
  const here=dialogContext;
  b.disabled=true;
  try{
   const ok=await action({action:'furnitureUse',id:a.id,building:a.building||undefined,mode:a.mode,
    ...(a.item?{item:a.item}:{}),...(a.qty?{qty:Number(a.qty)}:{})});
   if(ok&&dialogContext===here){if(me().rest||a.mode==='sit'){stopMotion();$('dialog').close();selected=null;hud(true);}else body();}
  }finally{if(b.isConnected)b.disabled=false;}
  return;
 }
 if(act==='furnitureCraft'||act==='furniturePack'){
  const here=dialogContext;b.disabled=true;
  try{
   const ok=await action(act==='furnitureCraft'?{action:act,item:a.item}:{action:act,id:a.id,building:a.building});
   if(ok&&here===dialogContext){
    if(here.which==='furniture'){selected=null;$('dialog').close();}
    else if(here.which==='crafting'&&act==='furnitureCraft'){here.craftLastItem=a.item;body();}
    else{
     body();
    }
   }
  }finally{if(b.isConnected)b.disabled=false;}
  return;
 }
 if(act==='socialNpcOffer'&&dialogContext?.which==='resident'&&!b.disabled){
  const here=dialogContext;b.disabled=true;
  try{
   if(await action({action:act,kind:a.kind,id:a.id})&&here===dialogContext)hudSheet.close();
   updateInviteHud();
  }finally{if(b.isConnected)b.disabled=false;}
  return;
 }
 if(dialogContext?.which==='social'&&['socialOffer','socialReply','socialKick','socialLeave'].includes(act)){
  const held=dialogContext;if(held.socialBusy)return;held.socialBusy=true;b.disabled=true;
  try{await action({action:act,kind:a.kind,id:a.id,...(a.target?{target:a.target.startsWith('member:')?a.target:Number(a.target)}:{}),...(act==='socialReply'?{accept:a.accept==='yes'}:{})});}
  finally{held.socialBusy=false;if(b.isConnected)b.disabled=false;if(held===dialogContext)body();}
  return;
 }
 if(act==='subclassRecover'&&dialogContext?.which==='special'&&dialogContext.specialClass===a.class){
  const scope=dialogContext;if(scope.specialBusy)return;scope.specialBusy=true;b.disabled=true;
  try{await action({action:'subclassRecovery',classId:a.class});}finally{scope.specialBusy=false;if(b.isConnected)b.disabled=false;if(scope===dialogContext)body();}
  return;
 }
 if(dialogContext?.which==='special'&&dialogContext.specialClass==='cls-the-taxidermist-scavenger-weaver'&&['graftToggle','graftPart','graftConfirm','graftHarvest','graftPreference'].includes(act)){
  const scope=dialogContext,g=s.subclassGraftView??realmSubclassGraftView(s,me());if(!g||scope.specialBusy)return;
  if(act==='graftToggle'){scope.graftOpen=!scope.graftOpen;scope.graftDraft=[...(g.selection??[])];}
  else if(act==='graftPart'){
   const draft=scope.graftDraft??=[...(g.selection??[])],i=draft.indexOf(a.part);
   if(i>=0)draft.splice(i,1);else if(g.parts?.[a.part]>0&&draft.length<(g.three?3:2))draft.push(a.part);
  }else{
   const request=act==='graftConfirm'?{action:'subclassGraftSelect',parts:scope.graftDraft??[]}:
     act==='graftHarvest'?{action:'subclassGraftHarvest',body:a.body,part:a.part}:{action:'subclassGraftPreference',part:a.part||null};
   scope.specialBusy=true;b.disabled=true;
   try{await action(request);}finally{scope.specialBusy=false;if(b.isConnected)b.disabled=false;}
  }
  if(scope===dialogContext)body();return;
 }
 if(dialogContext?.which==='special'&&['specialInspect','specialConfirm','specialClose','specialRadialBack','specialZoom','specialCenter','specialFit','specialJump'].includes(act)){
  const scope=dialogContext;if(scope.specialBusy)return;
  if(act==='specialClose')delete scope.specialNode;
  else if(act==='specialRadialBack'){
   delete scope.specialClass;delete scope.graftOpen;delete scope.graftDraft;scope.specialNode=scope.specialReturnNode;delete scope.specialReturnNode;
   scope.specialCenterRequested=scope.specialNode?{id:scope.specialNode}:true;
  }else if(act==='specialZoom'){specialZoomCenter(Math.pow(1.25,Number(a.delta)));return;}
  else if(act==='specialFit'){
   const board=currentSpecialBoard(),v=board?.dataset.bounds?.split(',').map(Number);
   if(v?.length===4&&v.every(Number.isFinite)){
    scope.specialZoom=specialZoom(Math.min(Math.max(20,board.clientWidth-94)/Math.max(1,v[2]-v[0]),Math.max(20,board.clientHeight-94)/Math.max(1,v[3]-v[1])));
    scope.specialCenterRequested={x:(v[0]+v[2])/2,y:(v[1]+v[3])/2};
   }
  }else if(act==='specialCenter')scope.specialCenterRequested=true;
  else if(act==='specialJump'){scope.specialNode=a.id;scope.specialCenterRequested={id:a.id};}
  else{
   const node=proceduralNode(me(),a.id)??(!scope.specialClass?baseTrainingNode(me(),a.id):null);if(!node)return;
   if(act==='specialConfirm'&&scope.specialNode!==a.id)return;
   if(scope.specialNode!==a.id){scope.specialNode=a.id;}
   else if(node.kind==='class'&&node.owned&&node.classId){
    scope.specialReturnNode=a.id;scope.specialClass=node.classId;delete scope.specialNode;scope.specialCenterRequested=true;
   }else{
    const actOn=node.kind==='root'&&!scope.specialClass&&node.available?{action:'stat',stat:node.stat}:
     ['flat','element','training'].includes(node.kind)&&node.available&&!specialElementPending(node)?{action:'specialLearn',id:node.id}:null;
    if(actOn){
     scope.specialBusy=true;b.disabled=true;
     try{await action(actOn);}finally{scope.specialBusy=false;if(b.isConnected)b.disabled=false;}
    }
   }
  }
  if(scope!==dialogContext)return;
  body();
  if(scope.specialNode){const node=Array.from($('body').querySelectorAll('.special-radial-node,.special-training-button')).find(n=>n.dataset.id===scope.specialNode);if(node?.classList.contains('special-training-button'))node.scrollIntoView({block:'nearest',inline:'nearest'});node?.focus({preventScroll:true});}
  else if(scope.specialClass)$('body').querySelector('.special-radial-node.root')?.focus({preventScroll:true});
  return;
 }

 if(act==='fallExport'&&mode==='solo'&&dialogContext?.which==='fallen'){
  b.disabled=true;const context=dialogContext;
  try{
   if(await exportSoloFall(s,role)===false)throw Error('Export unavailable');
   context.line='Final snapshot downloaded.';context.error=false;
  }catch{context.line='The snapshot could not be downloaded from this browser.';context.error=true;}
  finally{b.disabled=false;if(context===dialogContext)body();}
  return;
 }
 if(act==='endRun'&&dialogContext?.which==='fallen'&&!dialogContext.successionBusy){
  const context=dialogContext;context.successionBusy=true;b.disabled=true;
  try{
   if(!await action({action:'endRun'}))return;
   if(mode==='solo')put(KEY,s);else await action({action:'leave'},true);
   showRealmMainMenu(canStartFreshAfterBleedout(s,me())?'Your character’s run has ended. Continue this realm to start a new character.':
    'This run has ended. Start a new realm when you’re ready.');
  }finally{context.successionBusy=false;b.disabled=false;}
  return;
 }
 if(act==='succession'&&['fallen','soulSuccession'].includes(dialogContext?.which)&&!dialogContext.successionBusy){
  const context=dialogContext;context.successionBusy=true;b.disabled=true;
  try{
   const appearance=a.choice==='new'?await characterCreator.choose({kind:'newLife',trigger:b}):null;
   if(a.choice==='new'&&(!appearance||context!==dialogContext))return;
   if(await action({action:'succession',choice:a.choice,id:a.id,...(appearance?{appearance}:{})}))$('dialog').close();
  }finally{context.successionBusy=false;b.disabled=false;}
  return;
 }
 if(act==='subclassCycle'&&dialogContext?.which==='spellbook'){
  dialogContext.subclassSpellSelection=cycleSubclassSlot(me(),dialogContext.subclassSpellSelection,a.code,Number(a.dir));body();
  [...$('body').querySelectorAll('[data-act=subclassCycle]')].find(el=>el.dataset.code===a.code&&el.dataset.dir===a.dir)?.focus({preventScroll:true});
  return;
 }
 if(['subclassReady','subclassClear'].includes(act)&&dialogContext?.which==='spellbook'){
  const here=dialogContext;
  if(await action(act==='subclassClear'?{action:'subclassReady',id:null}:{action:'subclassReady',id:a.id,letters:[...(a.code??'')]},false)&&here===dialogContext)body();
  return;
 }
 if(act==='spellMediaOpen'){itemPopups.close();return spellMediaUI?.open({kind:a.kind??'scroll',id:a.drop??a.id,drop:a.drop});}
 if(act==='elementalOpenGrimoire')return elementalUI.open(a.book);
 if(act==='elementalBindLegacyBook'){
  await action({action:'elemental',op:'bindLegacyBook'},false,r=>{if(r?.ok&&r.bookId)elementalUI.open(r.bookId);});return;
 }
 if(elementalUI.handleSheetAction(act,a))return;
 if(act==='rpgFocus'&&b.hasAttribute('data-item-popup')){
  (dialogContext.rpgFocus??={})[a.section]=a.id;return;
 }
 if(act==='rpgFocus'&&['inventory','spellbook','build','quests','forgeParts','storage'].includes(a.section)){
  const list=b.closest('.rpg-list'),scroll=list?.scrollTop??0;
  (dialogContext.rpgFocus??={})[a.section]=a.id;body();
  const current=[...$('body').querySelectorAll('[data-act=rpgFocus]')].find(n=>n.dataset.section===a.section&&n.dataset.id===a.id);
  const nextList=current?.closest('.rpg-list');if(nextList)nextList.scrollTop=scroll;
  current?.focus({preventScroll:true});
  if(e.detail&&matchMedia('(max-width: 620px)').matches)current?.closest('.rpg-dossier')?.querySelector('.rpg-detail')?.scrollIntoView({block:'nearest'});
  return;
 }
 if(dialogContext?.which==='crafting'&&['selectCraftRecipe','craftFindIngredient','craftPage','craftPlanChange','clearCraftPlan'].includes(act)){
  impactAudio.play('paperPlans',.52);
  if(act==='selectCraftRecipe'||act==='craftFindIngredient'){
   if(act==='craftFindIngredient'){dialogContext.craftCategory='all';dialogContext.craftStation='all';dialogContext.craftSearch='';dialogContext.craftOnly=false;delete dialogContext.craftPage;}
   dialogContext.craftRecipe=a.id;body();
   const detail=$('body').querySelector('.recipe-detail');
   if(detail&&detail.getBoundingClientRect().top>=$('body').querySelector('.recipe-browser').getBoundingClientRect().bottom-1)detail.scrollIntoView({block:'nearest'});
   return;
  }
  if(act==='craftPage'){dialogContext.craftPage=Math.max(0,Number(a.page)||0);delete dialogContext.craftRecipe;body();return;}
  const plan=dialogContext.craftPlan??={};
  if(act==='clearCraftPlan')dialogContext.craftPlan={};
  else if(/^[A-Za-z0-9:_-]{1,80}$/.test(a.id??'')){
   const n=Object.hasOwn(plan,a.id)?plan[a.id]:0;
   if(a.mode==='remove'&&n<=1)delete plan[a.id];
   else if(a.mode==='remove')plan[a.id]=n-1;
   else if(a.mode==='add'&&n<99&&(n||Object.keys(plan).length<20)){plan[a.id]=n+1;dialogContext.craftShoppingOpen=true;}
  }
  body();return;
 }
 if(['buildTab','questTab','packFilter'].includes(act)){
  impactAudio.play(act==='packFilter'?'paperShuffle':'paperTurn',.49);
  dialogContext[act]=a.kind;body();
  if(act==='questTab'&&a.kind==='leads'&&dialogContext.which==='quests')firstDay.mark('leads');
  [...$('body').querySelectorAll('[aria-pressed=true]')].find(n=>n.dataset.act===act&&n.dataset.kind===a.kind)?.focus({preventScroll:true});
  return;
 }
 if(act==='localExport'){
  try{
   const r=await fetch('/api/local-transfer',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({key,kind:a.kind})});
   if(!r.ok)throw Error('The transfer could not be exported.');
   const blob=await r.blob(),v=JSON.parse(await blob.text());
   const url=URL.createObjectURL(blob),link=document.createElement('a');link.href=url;link.download='Ashen-'+a.kind+'.json';link.click();setTimeout(()=>URL.revokeObjectURL(url),5000);
   dialogContext.line='Downloaded. Share this fingerprint separately with the receiving host: '+v.sender;dialogContext.error=false;body();
  }catch{dialogContext.line='Could not export. Check that you still own this realm in the same browser.';dialogContext.error=true;body();}
  return;
 }
 if(act==='resumeGame'){$('dialog').close();return;}
 if(act==='openSave')return open('save');
 if(act==='openLoad')return open('load');
 if(act==='settings')return open('settings');
 if(act==='controls')return open('help');
 if(act==='saveLivingCopy'||act==='downloadLivingCopy'){
  const pane=dialogContext;
  b.disabled=true;
  try{await saveLiving(act==='downloadLivingCopy',false,true);}
  finally{b.disabled=false;if(dialogContext===pane)body();}
  return;
 }
 if(act==='saveRealmNow'||act==='downloadRealm'){
  if(mode!=='solo')return;
  let ok=false;
  try{
   ok=act==='downloadRealm'?downloadSoloRealm(s):put(KEY,s);
  }catch{}
  dialogContext.line=ok?(act==='downloadRealm'?'Realm backup downloaded.':'Realm saved to this browser.'):'Could not '+(act==='downloadRealm'?'download':'save')+' this realm.';
  dialogContext.error=!ok;body();return;
 }
 if(act==='thoughtBubbles'&&dialogContext?.which==='settings'){
  thoughtBubbles=!thoughtBubbles;
  put(THOUGHTS_PREF,thoughtBubbles);privateThoughts.clear();if(!thoughtBubbles)overheadSpeech.hideThoughts();
  body();$('body').querySelector('[data-act="thoughtBubbles"]')?.focus({preventScroll:true});return;
 }
 if(act==='developerSpectator'){
  if(localDeveloperControls()&&!mode&&dialogContext?.which==='developerTools'){
   $('dialog').close();startSpectator();
  }
  return;
 }
 if(act==='gameOptions')return open('gameOptions');
 if(act==='connections')return open('connections');
 if(act==='displayOptions')return open('display');
 if(act==='soundOptions')return open('sound');
 if(act==='backupRefresh')return refreshBackupStatus();
 if(act==='backupSync')return localSettings('/api/local-settings',{action:'sync'});
 if(act==='backupDisconnect'){
  if(confirm('Stop future GitHub backups? Existing checkpoints and local saves will stay intact.'))await localSettings('/api/local-settings',{action:'disconnect'});
  return;
 }
 if(act==='realmOptionsReset'){if(confirm('Restore the default game rules? This will not reset your world or progress.'))await saveGameOptions(null);return;}
 if(act==='hubSetting'){await hubPreference(a.enabled==='yes');return;}
 if(act==='partyFreePlay'){if(await action({action:'partyFreePlay',enabled:s.freePlay!==true}))body(true);return;}
 if(act==='forgeWithoutParts'){
  const d=dialogContext,station=d?.which==='furniture'&&d.fixtureForge?{fixture:d.context.id,building:d.context.inside??null}:{};
  if(await action({action:'gearAssemble',id:a.id,kind:a.kind,parts:[],...station})&&dialogContext===d)body(true);
  return;
 }
 if(act==='hubSync'){await fetchHub(true);return;}
 if(act==='hubPage'){dialogContext.hubPage=Number(a.page);body();return;}
 if(act==='npcQuest'){
  const here=dialogContext;b.disabled=true;
  try{await action({action:'npcQuest',id:a.id,choice:a.choice});if(dialogContext===here)body();}
  finally{if(b.isConnected)b.disabled=false;}
  return;
 }
 if(act==='hubOffer'){
  const previous=dialogContext;
  if(await action({action:'hubOffer',id:a.id,quest:a.quest})&&dialogContext===previous){previous.line='Quest added as an offer. Accept it below to begin.';previous.error=false;body();}
  return;
 }
 if(act==='teardownMode'&&Object.hasOwn(teardownLabels,a.kind)){
  if(me().inside||houseLevel(me())){dialogContext.line='Step outside before marking a teardown.';dialogContext.error=true;body();return;}
  cursor=null;placementPreview=null;selected=null;rotatingPlacement=null;touchInspect=false;
  blockInput('mouse',false);beginBuildPlacement({type:'teardown',kind:a.kind});
  hint(a.kind==='building'?'Choose a building to mark for deconstruction.':'Choose a road tile to mark for removal.');hud();
  return;
 }
 if(act==='cancelTeardown'&&Object.hasOwn(teardownLabels,a.kind)){
  const here=dialogContext;b.disabled=true;
  try{
   const order={action:'cancelTeardown',kind:a.kind,...(a.kind==='building'?{id:a.id}:{x:Number(a.x),y:Number(a.y)})};
   if(await action(order)&&dialogContext===here)body();
  }finally{if(b.isConnected)b.disabled=false;}
  return;
 }
 if(act==='reserveHome'){await action({action:'reserveHome',id:a.id,reserve:a.reserve==='yes'});return;}
 if(act==='hostReleaseClaim'){
  const target=s.buildings[a.id],pane=dialogContext;
  if(!canHostReleaseClaim(target)||!confirm('Release the personal claim on this building? Its furniture and contents will stay where they are.'))return;
  b.disabled=true;
  try{if(await action({action:'partyReleaseClaim',id:target.id})&&dialogContext===pane)body();}
  finally{if(b.isConnected)b.disabled=false;}
  return;
 }
 if(act==='buyNpcBusiness'){
  const price=Number(a.quote),here=dialogContext;
  if(!Number.isSafeInteger(price)||!confirm('Buy this business for up to '+price+' gold? Its staff will stay on.'))return;
  await action({action:'businessPurchase',id:a.id,quote:price});if(dialogContext===here)body(true);return;
 }
 if(act==='propertyClaim'){
  const release=a.release==='yes';
  if(release&&!confirm('Release this property back to your faction?'))return;
  await action({action:'propertyClaim',id:a.id,release});return;
 }
 if(act==='businessTab'){
  if(dialogContext?.which!=='building'||!['staffing','finances','operations'].includes(a.kind))return;
  dialogContext.businessTab=a.kind;body();return;
 }
 if(act==='businessManage'){
  const here=dialogContext;if(!here||here.which!=='building'||here.context!==a.id||b.disabled)return;
  const value=name=>{
   const x=$('body').querySelector('[data-business-field="'+name+'"]')?.value;
   return x!=null&&x.trim()!==''?Number(x):null;
  };
  const extra=a.mode==='hiring'?{enabled:a.enabled==='yes'}:
   a.mode==='schedule'?{hours:{sleep:value('sleep'),work:value('work'),relax:value('relax')}}:
   ['fund','draw'].includes(a.mode)?{quantity:value('quantity')}:{};
  b.disabled=true;
  try{
   if(await action({action:'businessManagement',mode:a.mode,id:a.id,...extra})&&dialogContext===here){
    if(a.mode==='schedule'||a.mode==='resetSchedule')delete here.businessDraft;body();
   }
  }finally{if(b.isConnected)b.disabled=false;}
  return;
 }
 if(act==='propertyStaff'){
  if(a.mode==='fire'&&!confirm('Dismiss this worker? They will keep their home and remain in the settlement.'))return;
  await action({action:'propertyStaff',id:a.id,person:a.person,mode:a.mode});return;
 }
 if(act==='commissionRegiment'){const n=s.people[a.id];if(warControls()?.watch&&n)return speakWarShortcut(n.name+': Commission a regiment');await action({action:'commissionRegiment',id:a.id});return;}
 if(act==='residentGift'){await action({action:'dialogue',id:a.id,choice:'gift',item:a.item});return;}
 if(act==='doorChoice'){
  const prior=dialogContext;
  if(await action({action:'door',id:a.id,mode:a.mode})&&dialogContext===prior&&!s.buildings[a.id]?.door?.locked)$('dialog').close();
  return;
 }
 if(act==='localReply'){
  if(a.choice==='declareWar'&&!confirm('Declare war? This faction may send an army against your settlement.'))return;
  const here=dialogContext;
  if(a.choice==='royalCounsel'){
   let report;const ok=await action({action:'dialogue',id:a.id,choice:a.choice},true,r=>{report=r;});
   if(here===dialogContext&&here){
    if(ok&&report?.townReport){here.requestedTownReport=report.townReport;here.line='';}
    else if(report){here.line=report.message;here.error=!ok;}
    body();
    if(ok&&report?.townReport)$('body').querySelector('.audience-card')?.scrollIntoView({block:'nearest'});
   }
   return;
  }
  const ok=await action({action:'dialogue',id:a.id,banner:a.banner==='yes',choice:a.choice,job:a.job,...(a.workplace?{workplace:a.workplace}:{}),...(a.parent?{parent:a.parent}:{}),...(a.child?{child:a.child}:{})});
  if(ok&&here===dialogContext){
   if(a.choice==='tryChild')$('dialog').close();
   else if(a.choice==='job'&&here?.page==='jobs'){here.page='';body();}
  }
  return;
 }
 if(act==='townWork'){
  const here=dialogContext;
  const ok=await action({action:act,mode:a.mode,id:a.id,job:a.job,workplace:a.workplace});
  if(here&&here===dialogContext&&(ok||a.mode==='businessJoin')){
   if(ok&&(a.mode==='join'||a.mode==='businessJoin'))here.page='';body();
  }return;
 }
 if(act==='resumeStarterHome'){
  const plan=realmCivicHomeAdvice(s,me());
  if(plan?.permitted&&!plan.built&&!plan.site)enterStarterPlacement(plan.zone);
  return;
 }
 if(act==='advisorHome'){
  const here=dialogContext;
  if(b.disabled)return;
  b.disabled=true;
  try{
   let reply;
   if(await action({action:'advisorHome',id:a.id},false,r=>{reply=r;})&&here===dialogContext&&reply?.civicHome)enterStarterPlacement(reply.civicHome);
  }finally{if(b.isConnected)b.disabled=false;}
  return;
 }
 if(act==='advisorGuideStep'){
  if(dialogContext?.which!=='resident'||!['advisorGuide','warAdvisorGuide'].includes(dialogContext.page))return;
  dialogContext.guideStep=Math.max(0,Math.min(2,Number(a.step)||0));body();return;
 }
 if(act==='advisorGuideBuild'){
  if(dialogContext?.which==='resident'&&dialogContext.page==='advisorGuide'&&canManageCivicTown(s,me(),s.people[dialogContext.context]))open('build');
  return;
 }
 if(act==='roomDuration'){dialogContext.roomNights=Number(a.nights)||1;body();return;}
 if(act==='talkPage'){
  dialogContext.page=a.kind;dialogContext.line='';dialogContext.conversation=null;
  if(a.kind==='advisorGuide'||a.kind==='warAdvisorGuide')dialogContext.guideStep=0;
  body();return;
 }
 if(act==='openRequisition'){open('requisition',a.id);return;}
 if(act==='residentService'){
  const here=dialogContext;
  if(b.disabled)return;b.disabled=true;
  try{
   let reply;await action({action:'businessConversation',id:a.person},false,r=>{reply=r;});
   if(dialogContext===here&&reply?.service===a.id&&s.buildings[a.id]){
    open(s.buildings[a.id].type==='posthouse'?'posthouse':'building',a.id);dialogContext.conversation=reply.conversation;body();
   }
  }finally{if(b.isConnected)b.disabled=false;}
  return;
 }
 if(act==='gearPackTab'||act==='gearForgeTab'){
  dialogContext[act==='gearPackTab'?'packTab':'gearTab']=a.kind;dialogContext.line='';body();
  [...$('body').querySelectorAll('[aria-pressed=true]')].find(n=>n.dataset.act===act&&n.dataset.kind===a.kind)?.focus({preventScroll:true});return;
 }
 if(act==='gearSocket'||act==='gearCharge')a.socket=Number(a.socket);
 if(act==='gearSalvage'&&!confirm('Salvage this item for one material? Its parts and fitted runes are lost.'))return;
 if(['forgeCategory','counterTab'].includes(act)){
  dialogContext[act==='forgeCategory'?'category':'tradeTab']=a.kind;
  dialogContext.line='';body();return;
 }
 if(act==='partyOpen'){if(mode!=='solo'||soloTools.unlocked()){open('party');void refreshSoulRoster();}return;}
 if(act==='openGameplay'&&mayUseGameplay()){
  // This is a subpage of Developer Options, not a second floating window.
  // Keeping the parent parked would cover the map when picking on phones.
  if(dialogContext?.which==='party'){pageTrail.push(dialogContext);open('gameplayTools',null,true);}
  else open('gameplayTools');
  void useGameplay('view',null,role);return;
 }
 if(['dmPickLocation','dmHere','dmAuto','dmMoveHere'].includes(act)&&dialogContext?.which==='gameplayTools'&&dialogContext.gameplay?.campaign&&mayUseGameplay()){
  const pane=dialogContext;if(pane.gameplayBusy)return;
  if(act==='dmAuto'){void useGameplay('campaign',{command:'autoEvents',enabled:a.enabled==='true'},role);return;}
  if(act==='dmMoveHere'){
   const x=Number($('dmX')?.value),y=Number($('dmY')?.value);
   if(!Number.isFinite(x+y)||!$('dmX')?.value||!$('dmY')?.value)return interfaceError('Choose map coordinates first.',e);
   if(!confirm('Move the selected player to this location?'))return;
   pane.dmPoint={x,y};void action({action:'partyMovePlayer',targetRole:pane.gameplay.targetRole??role,x,y});return;
  }
  if(act==='dmHere'){pane.dmPoint={x:me().x,y:me().y};body();return;}
  stopMotion();if(cam.fp)changePerspective(false);
  selected=null;cursor=null;placementPreview=null;rotatingPlacement=null;
  placing={type:'dmPoint',buildSheet:pane};buildPlacementClickFence=true;hudDock.minimizeSheet();canvas.focus({preventScroll:true});
  hint('Pick a point on the map. This selects a location without modifying it.');hud();return;
 }
 if(act==='dmPerspectivePractice'&&dialogContext?.which==='gameplayTools'&&mayUseGameplay()){void useGameplay('campaign',{command:'perspectivePractice'},role);return;}
 if(act==='refreshGameplay'&&dialogContext?.which==='gameplayTools'){void useGameplay('view');return;}
 if(act==='devSpellMediaMaterials'){prepareSpellMediaMaterials();return;}
 if(act==='devSpellcraftPractice'){prepareSpellcraftPractice();return;}
 if(act==='devSpellcraftRefill'&&mode==='solo'&&soloTools.unlocked()&&dialogContext?.which==='gameplayTools'){
  const p=me(),r=applyDevCharacter(s,p,{refill:true,clearRecovery:true});if(r.ok){if(p.cooldowns)delete p.cooldowns['procedural-elemental'];put(KEY,s);}
  dialogContext.gameplay=soloGameplayAction({op:'view',targetRole:role}).gameplay;dialogContext.line=r.ok?'Vitals and elemental mastery recovery reset.':r.message;dialogContext.error=!r.ok;hud(true);body();return;
 }
 if(act==='devRefill'&&dialogContext?.which==='gameplayTools'){void useGameplay('character',{refill:true});return;}
 if(act==='devClearRecovery'&&dialogContext?.which==='gameplayTools'){void useGameplay('character',{clearRecovery:true});return;}
 if(act==='devSetHour'&&dialogContext?.which==='gameplayTools'){void useGameplay('world',{hour:Number(a.hour)});return;}
 if(act==='refreshSoulRoster'){void refreshSoulRoster();return;}
 if(act==='partyMovePlayer'){
  if(!(mode==='solo'?soloTools.unlocked():mode==='live'&&role===2&&party.host))return;
  const targetRole=Number(a.targetRole),target=targetRole===role?me():mode==='live'?party.players?.find(p=>p.role===targetRole&&p.online&&!p.banned&&!p.kicked):null;
  if(!target)return interfaceError('Choose a player who is still connected.',e);
  stopMotion();if(cam.fp)changePerspective(false);
  selected=null;cursor=null;placementPreview=null;rotatingPlacement=null;
  placing={type:'devPlayerMove',targetRole,name:target.name??'player'};
  $('dialog').close();hint('Choose clear, dry ground for '+placing.name+'. Escape cancels.');hud();return;
 }
 if(act==='resumeCopy'){try{await navigator.clipboard.writeText(key);hint('Private resume code copied. Never share it.');}catch{interfaceError('Clipboard access was blocked.',e);}return;}
 if(act==='rejoinGuest'){const row=(get(LIVE+'-guest')??[])[Number(a.index)];if(!mode&&row?.room){$('dialog').close();await live(null,false,{action:'status',room:row.room});}return;}
 if(act.startsWith('party')&&act!=='party'){
  const kind=act==='partyLinkWorld'?'world':act==='partyLinkPlayer'?'player':null;
  if(kind){
   if(!party.canInvite||kind==='world'&&!party.host)return;
   const v=await net?.send({action:'partyInvite',kind},true);
   if(!v?.result?.ok){interfaceError(v?.result?.message??'Invite could not be created.',e);return;}
   const q=v.result;
   createdPartyLink=location.origin+'/#party='+q.room+'.'+q.token+'.'+q.kind;body();
   try{await navigator.clipboard.writeText(createdPartyLink);hint(q.message);}catch{$('createdPartyLink')?.select();}
   return;
  }
  if(act==='partyApprove'&&!confirm('Add the charted region of this source world to your campaign? The original source world stays unchanged.'))return;
  if(act==='partyBan'&&!confirm('Ban this player from your realm?'))return;
  if(act==='partyRevoke'){if(!party.host)return;createdPartyLink='';}
  const annex=['partyApprove','partyDecline'].includes(act);
  if(await action({action:annex?'partyAnnex':act,targetRole:Number(a.targetRole)||undefined,...(annex?{approve:act==='partyApprove'}:{})}))body();
  return;
 }
 if(act==='exitRealm'){
  const pane=dialogContext;
  if(!mode||pane?.which!=='inGame'||pane.exiting)return;
  pane.exiting=true;$('close').disabled=true;$('menuBack').disabled=true;stopMotion();
  // Save first. A hosted leave is acknowledged only after the host writes the realm.
  const saveMode=mode,world=s;
  pane.line='Saving realm…';pane.error=false;body();
  const saved=saveMode==='solo'?put(KEY,world):await action({action:'leave'},true);
  $('close').disabled=false;$('menuBack').disabled=false;
  if(mode!==saveMode||dialogContext!==pane)return;
  if(!saved){
   pane.exiting=false;
   pane.line='Could not confirm the save. Your realm is still open. Try Exit realm again.';
   pane.error=true;body();return;
  }
  showRealmMainMenu(saveMode==='solo'?'Realm saved. Choose Continue to return.':
   'Progress saved on the host. '+(guestRoom?'Choose Earlier hosted realms to rejoin.':'Choose Continue to return.'));
  return;
 }
 if(act==='loadEarlier'){const row=(get(ARCHIVE)??[])[Number(a.index)];if(!mode&&row?.key){$('dialog').close();await live(row.key);}return;}
 if(act==='copy'){try{await navigator.clipboard.writeText(invite);hint('Invite copied.');}catch{$('invite').select();}return;}
 if(act==='view')return open('building',a.id);
 if(act==='clearSpell'){if(await action({action:'readySpell',spell:null}))body();return;}
 if(act==='viewConstruction')return open('construction',a.id);
 if(act==='upgradeBuildingLevel'){
  if(await action({action:act,id:a.id})){
   const q=Object.values(s.construction??{}).find(j=>j.target===a.id&&j.levelTo);
   if(q)open('construction',q.id);else body();
  }
  return;
 }
 if(act==='openBed')return open('bed');
 if(act==='sleep'){
  if(await action({action:'sleep',mode:a.mode})){stopMotion();$('dialog').close();hud(true);if(a.mode!=='family'||!s.socialView?.spouse)hint('Resting. Choose Wake or press Escape to get up.');}
  return;
 }
 if(act==='converse'){await talkTo(a.id);return;}
 if(act==='exportJournal'){
  const report={schema:1,seed:s.seed,gameTime:Math.floor(s.time),entries:s.director?.journal??[]};
  const url=URL.createObjectURL(new Blob([JSON.stringify(report,null,2)],{type:'application/json'}));
  const download=document.createElement('a');download.href=url;download.download='ashen-realm-campaign.json';download.click();setTimeout(()=>URL.revokeObjectURL(url),5000);return;
 }
 if(act==='placement'&&a.type==='flag'&&!playerFactionStyle(s,role)){
  // First-time faction naming is a child of Build, not a separate parked window.
  if(dialogContext?.which==='build'){
   pageTrail.push(dialogContext);
   return open('foundFaction',null,true);
  }
  return open('foundFaction');
 }
 if(act==='fortmode'&&Object.hasOwn(FORT_PROJECTS,a.type)){
  cursor=null;placementPreview=null;beginBuildPlacement({type:'fortification',fortType:a.type});
  hint('Choose a completed wall section.');return;
 }
 if(act==='workedRoadMode'||act==='roadmode'&&a.kind==='dirt'){
  if(activeEarthTool(me())!=='shovel'){interfaceError('Equip a shovel first, then choose Work road hexes.',e);return;}
  cursor=null;placementPreview=null;beginBuildPlacement({type:'workedRoad'});
  hint('Click or tap dry nearby ground to work one surface hex. Esc finishes.');hud();return;
 }
 if(['placement','roadmode','wallmode','zoning','livestockZoning'].includes(act)){
  cursor=null;placementPreview=null;
  const polygon=act==='zoning'||act==='livestockZoning';
  if(polygon){blockInput('mouse',false);clearInspection();selected=null;}
  beginBuildPlacement(act==='placement'?{...a,angle:0}:polygon?{id:a.id,type:act==='zoning'?'marketZone':'livestockZone',points:[]}:{...a,type:act==='wallmode'?'wall':'road'});
  hint(act==='placement'?'Aim to see the footprint in orange, then click to stake the site.':polygon?'Mark each corner. Right-click or tap Undo to remove one. Press E or tap Finish zone when ready.':'Click the '+placing.type+' start, then the endpoint.');return;
 }
 if(act==='goto'){action({action:'move',x:Number(a.x),y:Number(a.y)});$('dialog').close();pan=false;return;}
 if(act==='drawWell'){const here=dialogContext;if(await action({action:act,id:a.id})&&dialogContext===here)body();return;}
 if(['cartStore','cartTake'].includes(act)){
  const here=dialogContext,b=e.target.closest('button');
  if(!b||b.disabled)return;b.disabled=true;
  try{if(await action({action:act,id:a.id,item:a.item,qty:Number(a.qty)})&&dialogContext===here)body();}
  finally{if(b.isConnected)b.disabled=false;}
  return;
 }
 if(act==='carryIceBlock'||act==='dropIceBlock'){
  const here=dialogContext;
  if(await action({action:act,...(a.x!=null&&a.y!=null?{x:Number(a.x),y:Number(a.y)}:null)})&&here===dialogContext){
   if(act==='carryIceBlock'){$('dialog').close();selected=null;}else body();
  }
  return;
 }
 if(['carryCorpse','dropCorpse','rightBodyCart','hitchBodyCart','loadBodyCart','unloadBodyCart'].includes(act)){
  const here=dialogContext;
  if(await action({action:act,id:a.id,body:a.body})&&dialogContext===here){
   if(act==='carryCorpse'||act==='hitchBodyCart'||act==='loadBodyCart'&&here.which==='corpse'){$('dialog').close();selected=null;}
   else body();
  }
  return;
 }
 if(act==='lootDrag'){
  const container=realmPackView(s,me())?.active??'pockets';
  return corpseTransferAction({id:a.id,mode:'take',source:{item:a.item,slot:a.slot,qty:Math.min(999,Number(a.qty)||1)},target:{container}},e);
 }
 if(act==='corpseLoot'||act==='harvestCorpse'){
  const here=dialogContext,ok=await action({action:act,id:a.id,item:a.item,qty:Number(a.qty)||1,all:a.all==='yes',stack:a.stack==='yes'});
  if(ok&&dialogContext===here)body();return;
 }
 if(act==='gearPart'&&a.fixture&&!a.building)delete a.building;
 if(dialogContext?.which==='furniture'&&dialogContext.fixtureForge&&['gearPart','gearRune','gearSocket','gearCharge','gearRepair','gearSalvage','gearScrapPart'].includes(act)){
  a.fixture=dialogContext.context.id;a.building=dialogContext.context.inside??null;
 }
 if(a.quote!=null)a.quote=Number(a.quote); if(a.qty)a.qty=Number(a.qty);if(a.self)a.self=true;
 if(act==='ability')a.target=selected?.sel==='enemy'?selected.id:null;
 if(act==='plant'){a.x=me().x;a.y=me().y;}
 if(act==='packPlant'||act==='replantRootBall'){a.x=Number(a.x);a.y=Number(a.y);if(a.slot!=null)a.slot=Number(a.slot);}
 if(act==='earthField'){
  const eye=me(),aim=aimHero(eye)??[eye.aimX??1,eye.aimY??0];
  const target=['shovel','road','snowHand','snowShovel'].includes(a.mode)?{x:Number(a.x),y:Number(a.y)}:
   a.mode==='pick'?{z:Math.min(excavationLayer(s,...excavationNeighbor(eye,aim),s.fineEarth?.[hexKey(...excavationNeighbor(eye,aim))]?.n??0).z-.0005,(eye.excavationZ??groundHeight(s,eye.x,eye.y))+.18)}:{};
  if(await action({action:'excavate',mode:a.mode,aim,...target}))body();
  return;
 }
 if(act==='earthHands'){
  if(await action({action:'earthHands',mode:a.mode,material:a.material}))$('dialog').close();
  return;
 }
 if(act==='earth'&&a.fine==='true'){a.fine=true;a.volumetric=a.volumetric==='true';a.x=Number(a.x);a.y=Number(a.y);}
 if(await action({action:act,...a})){

  if(act==='gather'){
   $('dialog').close();selected=null;thoughtNote('Resource gathered.');return;
  }
  if(act==='muster')hint('Troops are marching to their formation positions.');
  if(act==='attack')hint('Attack landed.');
  if(act==='ballista'&&a.mode==='pack'){$('dialog').close();selected=null;return;}
  body();
 }
});
$('body').addEventListener('input',e=>{
 if(e.target.hasAttribute?.('data-bucket-select')&&dialogContext){dialogContext.bucketContainer=e.target.value;body(true);$('body').querySelector('[data-bucket-select]')?.focus({preventScroll:true});return;}
 if(e.target.id==='physicalPackTransfer'&&dialogContext?.which==='physicalPack'){dialogContext.otherPack=e.target.value;body();$('physicalPackTransfer')?.focus({preventScroll:true});return;}
 if(e.target.id==='ruleFilter'&&dialogContext?.which==='gameOptions'){dialogContext.ruleFilter=e.target.value;filterGameOptions();}
});
$('body').addEventListener('invalid',e=>{
 if(e.target.form?.id==='realmOptionsForm')e.target.closest('details').open=true;
},true);
$('body').addEventListener('toggle',e=>{
 if(e.target.matches?.('details[data-body-kit]')&&dialogContext?.which==='pack'&&e.target.isConnected){dialogContext.bodyKitOpen=e.target.open;return;}
 if(dialogContext?.which!=='gameOptions'||!e.target.dataset.optionGroup||!e.target.isConnected)return;
 dialogContext.optionGroups=new Set([...$('body').querySelectorAll('[data-option-group][open]')].map(d=>d.dataset.optionGroup));
},true);
$('body').addEventListener('change',e=>{
 const gearField=e.target.dataset.gearChange;
 if(dialogContext&&['gearPartFilter','gearKind','gearFocus'].includes(gearField)){
  dialogContext[gearField]=e.target.value;if(gearField==='gearKind')dialogContext.gearParts={};body();return;
 }
 if(dialogContext&&e.target.dataset.gearPart!==undefined){
  (dialogContext.gearParts??={})[e.target.dataset.gearPart]=e.target.value;return;
 }
 if(e.target.form?.id==='displayForm'&&e.target.name==='resolution')reflectDisplayResolution(e.target.form);
});
$('body').addEventListener('submit',async e=>{
 e.preventDefault();
 if(e.target.id==='factionFoundingForm'){
  const f=new FormData(e.target),factionName=cleanFactionName(f.get('factionName')),factionColor=cleanFactionColor(f.get('factionColor'));
  if(!factionName||!factionColor){dialogContext.line='Choose a faction name and color.';dialogContext.error=true;body();return;}
  cursor=null;placementPreview=null;
  const prior=pageTrail.at(-1);
  if(prior?.which==='build'){pageTrail.pop();open('build',prior.context,true,prior);}
  beginBuildPlacement({type:'flag',factionName,factionColor,angle:0});
  hint('Aim to preview the orange flag footprint, then click to stake it. Escape or right-click cancels.');return;
 }

 if(e.target.id==='githubBackupForm'){
  if(connectionBusy||!e.target.reportValidity())return;
  const f=new FormData(e.target);e.target.elements.token.value='';
  await localSettings('/api/local-settings',{action:'connect',repository:f.get('repository'),token:f.get('token')});return;
 }
 if(['importLivingForm','importSoloForm'].includes(e.target.id)){
  const pane=dialogContext,kind=e.target.id,file=new FormData(e.target).get('file');
  if(pane?.which!=='load'||pane.importing)return;
  pane.importing=true;
  try{
   const data=await readSaveFile(file);
   if(dialogContext!==pane)return;
   if(kind==='importLivingForm'){
    if(!importLiving(data))throw Error('This file is not an available living character copy.');
    pane.line='Living character imported. Select it from Living characters when entering a realm.';
   }else{
    if(!storeImportedSolo(data))return;
    if(mode==='solo'){showRealmMainMenu('Solo realm imported. Choose Continue to play it.');return;}
    $('resume').hidden=false;
    pane.line='Solo realm imported. Exit to the main menu and choose Continue when you are ready to play it.';
   }
   pane.error=false;
  }catch(err){if(dialogContext===pane){pane.line=err.message;pane.error=true;}}
  finally{pane.importing=false;if(dialogContext===pane)body();}
  return;
 }
 if(e.target.id==='transferStageForm'){
  if(connectionBusy||!e.target.reportValidity())return;
  const pane=dialogContext,f=new FormData(e.target),file=f.get('file');
  try{
   if(file.size>2100000)throw Error('Choose a signed transfer file under 2.1 MB.');
   const raw=await file.text();
   if(dialogContext===pane)await localSettings('/api/local-stage',{file:raw,fingerprint:f.get('fingerprint').toLowerCase()});
  }catch(err){if(dialogContext===pane){pane.line=err.message;pane.error=true;body();}}
  return;
 }
 if(e.target.id==='gearAssembleForm'){
  if(!e.target.reportValidity())return;
  const d=dialogContext,parts=new FormData(e.target).getAll('part');
  const station=d?.which==='furniture'&&d.fixtureForge?{fixture:d.context.id,building:d.context.inside??null}:{};
  if(await action({action:'gearAssemble',id:e.target.dataset.id,kind:e.target.dataset.kind,parts,...station})&&dialogContext===d){d.gearParts={};body();}
  return;
 }
 if(e.target.id==='realmOptionsForm'){
  if(!e.target.reportValidity())return;
  const source=mode?s:{calendar:{version:1,anchor:30,pace:5},options:get(OPTIONS_KEY)??{}};
  const changes={};for(const [k,v] of new FormData(e.target))if(Object.hasOwn(REALM_OPTIONS,k)&&Number(v)!==realmOption(source,k))changes[k]=Number(v);
  if(!Object.keys(changes).length){dialogContext.line='No changes to save.';dialogContext.error=false;body();return;}
  await saveGameOptions(changes);return;
 }
 if(e.target.id==='displayForm'){
  const f=new FormData(e.target),prev=screenSettings.current();
  const submit=e.target.querySelector('button[type=submit]');submit.disabled=true;
  try{
   const resolution=f.get('resolution'),result=await screenSettings.apply({mode:document.fullscreenElement?'fullscreen':f.get('mode'),resolution,
    width:resolution==='custom'?Number(f.get('width')):prev.width,height:resolution==='custom'?Number(f.get('height')):prev.height});
   if(result.ok){
    fogPreference=chooseFog(f.get('distanceFog'));put(FOG_PREF,fogPreference);
    await choosePerspective(f.get('worldView'));
    screenSettings.resize(cam);if(dialogContext?.which==='display')body();
   }
   if($('displayResult'))$('displayResult').textContent=result.message;
  }finally{submit.disabled=false;}
  return;
 }
 if(e.target.matches('.party-soul')){
  const id=new FormData(e.target).get('target'),targetRole=Number(e.target.dataset.role);
  const kind=e.target.dataset.kind;
  const allowed=mode==='solo'?soloTools.unlocked():party.host||party.permissions?.includes(kind==='swap'?'soulSwap':'vessels');
  if(!allowed||!id||!Number.isSafeInteger(targetRole)||!['create','remove','swap'].includes(kind))return;
  if(kind==='create'){
   const fromBrowser=id.startsWith('browser:');
   const saved=fromBrowser&&(mode==='solo'||party.host)?roster.list().find(c=>browserVesselId(c)===id):null;
   if(fromBrowser&&!saved)return interfaceError('That Living Copy is no longer available in this browser.',e);
   cursor=null;placementPreview=null;rotatingPlacement=null;
   placing={type:'soulVessel',id,targetRole,...(saved?{profile:saved.profile,savedAt:saved.at}:null)};
   $('dialog').close();hint('Choose a clear spot for the empty vessel. Escape cancels.');return;
  }
  if(!confirm(kind==='remove'?'Remove this empty vessel from the realm?':'Swap the selected souls and transfer control of their bodies?'))return;
  const pane=dialogContext;
  const order=kind==='remove'?{action:'partySoulRemove',id,targetRole}:{action:'partySoulSwap',target:id,targetRole};
  if(await action(order)&&dialogContext===pane){
   if(mode==='solo')body();else await refreshSoulRoster();
  }
  return;
 }
 if(e.target.matches('.party-perms')){
  const f=new FormData(e.target);await action({action:'partyPerms',targetRole:Number(e.target.dataset.role),permissions:f.getAll('permissions'),aiAllowed:f.has('ai')});body();return;
 }
 if(e.target.id.startsWith('dm')&&dialogContext?.which==='gameplayTools'&&dialogContext.gameplay?.campaign&&mayUseGameplay()){
  const key=e.target.id.slice(2),data=Object.fromEntries(new FormData(e.target)),x=Number($('dmX')?.value),y=Number($('dmY')?.value);
  const commands={Settlement:'settlement',Terrain:data.command,Encounter:'encounter',Supplies:'supplies',Stock:'stock',Event:'event',Quest:'quest',Announce:'announce',Survey:'survey',Landscape:'landscape',Water:'water',Herd:'herd',Construction:'construction'};
  if(!Object.hasOwn(commands,key))return;
  const fields={...data,command:commands[key],x,y};
  if(!['Announce','Stock'].includes(key)&&(!$('dmX')?.value||!$('dmY')?.value||!Number.isFinite(x+y)))return interfaceError('Choose valid world coordinates.',e);
  for(const k of ['amount','radius','strength','recipient'])if(Object.hasOwn(fields,k))fields[k]=Number(fields[k]);
  if(key==='Encounter')fields.chief=data.chief==='on';
  if(Number.isFinite(x+y))dialogContext.dmPoint={x,y};
  if(!confirm('Apply '+key.toLowerCase()+' to the current realm?'))return;
  void useGameplay('campaign',fields,role);return;
 }
 if(e.target.id.startsWith('gameplay')&&dialogContext?.which==='gameplayTools'){
  const fields=gameplayFormValues(e.target);
  if(Object.keys(fields).length)await useGameplay(e.target.id==='gameplayWorld'?'world':'character',fields);
  else {dialogContext.line='Change a value before applying.';dialogContext.error=false;body(true);}
  return;
 }
 if(e.target.id==='partyEvent'||e.target.id==='partyStock'){
  const f=Object.fromEntries(new FormData(e.target));
  if(e.target.id==='partyEvent'&&!confirm('Start this event in the current world?'))return;
  await action({action:e.target.id==='partyEvent'?'partyEvent':'partyStock',...f,mode:'direct'});body();return;
 }
 if(e.target.id==='tradeform'){
  const here=dialogContext,order=here?.orderDraft,id=e.target.dataset.id;
  if(!order||order.market!==id||here.orderBusy)return;
  const sell={...order.sell},buy={...order.buy},quote={buy:{},sell:{}};
  if(s.marketEconomy===1)for(const [side,rows] of [['buy',buy],['sell',sell]])for(const [k,n] of Object.entries(rows))quote[side][k]=here.orderPrice?.(k,side,n);
  const button=e.submitter??e.target.querySelector('button[type=submit],.prim');
  here.orderBusy=true;if(button)button.disabled=true;
  try{
   if(await action({action:'market',id,sell,buy,quote})&&dialogContext===here){
    here.orderDraft=null;here.line='The market crew is loading your order.';body();
   }
  }finally{here.orderBusy=false;if(button?.isConnected)button.disabled=false;if(dialogContext===here&&s.marketEconomy===1)body();}
 }
});
$('body').addEventListener('submit',e=>{
 if(e.target.id!=='soundForm')return;
 e.preventDefault();const data=new FormData(e.target);
 audioPref=impactSettings({muted:data.has('muted'),volume:Number(data.get('volume'))});
 put(AUDIO_PREF,audioPref);impactAudio.settings(audioPref);impactAudio.unlock();
 stopRealmAmbience();impactAudio.play('paperConfirm',.60);
 dialogContext.line='Sound settings saved.';body();
});
$('body').addEventListener('change',e=>{
 if(e.target.name==='voice'&&e.target.form?.id==='talkForm')talkVoice=realmVoice(e.target.value);
});
const localDeafSpeech=new WeakMap();
function localSpeechView(now,p){
 const rows=soloSpeech.view(soloSpeechRoom,now),muted=localDeafSpeech.get(s)??new Set();
 if(realmActorDeaf(s,p)){for(const q of rows){muted.add(q.id);if(muted.size>96)muted.delete(muted.values().next().value);}localDeafSpeech.set(s,muted);return [];}
 return [...rows.filter(q=>!muted.has(q.id)),...realmWarSpeechView(s,p)];
}
async function speakRealmLine(message,voice){
 const p=me(),now=performance.now();
 if(commandTransition)return {ok:false,message:'Wait for Command mode to finish switching.'};
 if(!mode||p.hp<=0||p.ghost||realmIsSoul(p)||p.soulChannel||p.rest||p.bed)return {ok:false,message:'You cannot speak while downed, asleep, or in ghost mode.'};
 const facingCall=/^(?:face\s+this\s+way|hold\s+facing)[.!?]*$/iu.test(message.trim());
 const bearing=facingCall&&!realmActionChannel(p)?aimHero(interpolated.get(p.id)??p):null;
 if(mode==='solo'){
  const result=soloSpeech.say(soloSpeechRoom,p.id,message,now,null,voice);
  let war=null;
  if(result.ok){if(bearing)setRealmFacing(p,bearing);alertRealmSpeech(s,p,voice);war=realmWarCommandSpeech(s,p,message,voice);rtsViewAt=0;if(war?.message)hint(war.message);const herd=realmLivestockCommandSpeech(s,p,message,voice);if(herd?.message)hint(herd.message);}
  receiveNearbySpeech(localSpeechView(now,p),now);
  return {...result,war};
 }
 const packet=await net?.send({action:'realmSay',text:message,voice,...(bearing?{aim:bearing}:{})},true);rtsViewAt=0;
 if(packet?.warCommand?.message)hint(packet.warCommand.message);
 if(packet?.herdCommand?.message)hint(packet.herdCommand.message);
 return {...packet?.result??{ok:false,message:'Could not send. Try again.'},war:packet?.warCommand??null};
}
async function submitRealmTalk(form,status,isCurrent,refocus){
 const input=form.elements.message,button=form.querySelector('button[type=submit]');
 if(button.disabled||!mode||interruptChannelFromInput())return;
 const submitted=input.value,message=cleanRealmSpeech(submitted),voice=realmVoice(form.elements.voice?.value);
 if(!message){status.textContent='Enter a message of up to '+SPEECH_LIMIT+' characters.';return;}
 button.disabled=true;status.textContent='';
 try{
  const result=await speakRealmLine(message,voice);
  if(!isCurrent()||!form.isConnected)return;
  if(result.ok){
   // Acknowledgement belongs to this draft, not any text typed while waiting.
   if(input.value===submitted)input.value='';
   status.textContent=result.war?.message??'Sent.';
   if(result.war?.guardPick)guardSelection=null;
   if(result.war?.mapOrder||result.war?.guardPick){closeTalkOverlay(true);if($('dialog').open)$('dialog').close();rtsHud.update();}
   else if(refocus())input.focus({preventScroll:true});
  }else status.textContent=result.message;
 }catch{if(form.isConnected&&isCurrent())status.textContent='Could not send. Try again.';}
 finally{button.disabled=false;}
 }
 $('body').addEventListener('change',async e=>{
  const field=e.target?.closest?.('[data-field-camp-policy]');
  if(field&&dialogContext?.which==='fieldCampPolicy'){
   const ctx=dialogContext;field.disabled=true;
   const ok=await action({action:'fieldCampEntryPolicy',id:ctx.context,reason:field.dataset.fieldCampPolicy,enabled:field.checked});
   if(ctx===dialogContext){field.disabled=false;if(!ok)field.checked=!field.checked;body();}
   return;
  }
  const input=e.target?.closest?.('[data-camp-policy]');if(!input||dialogContext?.which!=='warPolicy')return;
  input.disabled=true;const ok=await action({action:'warGatePolicy',reason:input.dataset.campPolicy,enabled:input.checked});
  if(dialogContext?.which==='warPolicy'){input.disabled=false;if(!ok)input.checked=!input.checked;body();}
 });
 $('body').addEventListener('submit',e=>{
  if(e.target.id==='rtsAddress'){
   e.preventDefault();
   const f=new FormData(e.target),nums=f.getAll('captain'),names=f.getAll('troop');
   const parts=[...(nums.length?['Captain '+nums.join(', ')]:[]),...names];
   if(parts.length)void speakRtsShortcut(parts.join(' + '));else hint('Check a captain or troop type first.');
   return;
  }
  if(e.target.id!=='talkForm')return;
  e.preventDefault();const scope=dialogContext;
  void submitRealmTalk(e.target,$('talkStatus'),()=>dialogContext===scope,()=>true);
 });
 chatForm.addEventListener('submit',e=>{
  e.preventDefault();if(!mode)return;const epoch=talkEpoch;
  void submitRealmTalk(chatForm,chatStatus,()=>talkActive&&talkEpoch===epoch,()=>true);
 });
// A touch map tap may produce its compatibility click after the menu
// changes visibility. Do not let that click select another build card.
// A new deliberate pointer press or keyboard activation remains available.
let buildPlacementClickFence=false;
document.addEventListener('pointerdown',()=>{buildPlacementClickFence=false;},true);
document.addEventListener('click',e=>{
 if(buildPlacementClickFence&&e.detail>0&&hudSheet.contains(e.target)){
  e.preventDefault();e.stopImmediatePropagation();
 }
},true);
// Build placement is an operation on the current build sheet, not a new
// window. Keep its category, scroll, and navigation while the map is exposed.
function beginBuildPlacement(plan){
 placing=plan;buildPlacementClickFence=true;
 if(dialogContext?.which==='build'&&hudDock.sheetVisible()){
  plan.buildSheet=dialogContext;
  hudDock.minimizeSheet();
 }else $('dialog').close();
 canvas.focus({preventScroll:true});
}
function finishBuildPlacement(plan){
 if(placing!==plan)return false;
 placing=null;cursor=null;placementPreview=null;rotatingPlacement=null;drag=null;
 // A late server reply must never reopen a sheet after the player changed
 // realms, became downed, or deliberately switched to a different interface.
 if(plan.buildSheet&&mode&&me().hp>0&&!me().rescue&&!realmIsSoul(me())&&
    hudSheet.open&&dialogContext===plan.buildSheet){
  buildPlacementClickFence=true;
  hudDock.showSheet();
  body(true);
 }
 return true;
}
function cancelPlacement(){
 if(!placing)return false;
 // A submitted placement cannot be withdrawn before the server replies.
 if(placing.pending)return true;
 impactAudio.play('scrollFoldAway',.54);
 const kind=placing.type;
 if(kind==='musterGate'){resumeMusterGatePick();return true;}
 finishBuildPlacement(placing);
 hint(kind==='partyPing'?'Ping cancelled.':kind==='devPlayerMove'?'Player move cancelled.':'Placement cancelled.');hud();return true;
}
function escapeInRealm(){
 if(cancelRangedMouse()){drag=null;return;}
 if(cancelGuardPick())return;
 if(cam.fp&&document.pointerLockElement===canvas){document.exitPointerLock?.();return;}
 if(me().rest){void action({action:'wake'},true);return;}
 if(cancelPlacement())return;
 if(touchInspect||army||selected||pan||drag||inspection){
  clearInspection();touchInspect=false;army=null;selected=null;pan=false;drag=null;hud();return;
 }
 open('inGame');
}
// Cancel only shortcuts delivered to the page and only during focused gameplay.
const realmBrowserCombos=new Set(['a','b','d','e','f','g','h','i','j','l','n','o','p','r','s','t','u','w','x','z','arrowleft','arrowright','arrowup','arrowdown']);
// Gameplay owns Enter, including after a click leaves a button focused.
// Use capture so ordinary button and form defaults never fire first.
function dismissRealmInterface(){
 if(talkActive||!voiceOptions.hidden){closeTalkOverlay(true);return true;}
 if(hudDock.collapseMobile())return true;
 if(layoutEditor.active()){layoutEditor.lock();return true;}
 const modal=document.querySelector('dialog[open]:modal');
 if(modal){
  if(typeof modal.requestClose==='function')modal.requestClose();
  else if(modal.dispatchEvent(new Event('cancel',{cancelable:true})))modal.close();
  return true;
 }
 if(!$('gameMenu').hidden&&!$('gameMenu').hasAttribute('data-hud-minimized')){interactiveMenu(false,true);return true;}
 if(hudDock.sheetVisible()){
  if(!dialogContext?.exiting){captureSheet();hudSheet.close();canvas.focus({preventScroll:true});}
  return true;
 }
 return false;
}
function nearbyEnter(e){
 const input=e.target,form=input?.name==='message'&&input?.form?.id==='talkForm'?input.form:chatForm;
 const box=form.elements.message;
 if(form===chatForm){
  showNearbyVoice();
  if(!talkActive){activateTalkOverlay();return;}
  if(!cleanRealmSpeech(box.value)){closeTalkOverlay(true);return;}
 }
 if(s.warPlanning===1&&!isRtsRules()&&!warControls()?.watch&&battlePlanSpeechOrder(cleanRealmSpeech(box.value),realmVoice(form.elements.voice?.value))){
  const status=form.querySelector('[role=status]')??(form===chatForm?chatStatus:$('talkStatus'));
  if(status)status.textContent='Select Send to issue this battle order.';
  return;
 }
 const submit=form.querySelector('button[type=submit]');
 if(submit&&!submit.disabled)form.requestSubmit(submit);
}
document.addEventListener('keydown',e=>{
 if(!mode||e.defaultPrevented||e.isComposing||e.keyCode===229)return;
 const enter=e.key==='Enter',esc=e.key==='Escape';
 if(enter){
  e.preventDefault();e.stopPropagation();
  if(e.repeat||e.ctrlKey||e.metaKey||e.altKey||e.shiftKey||$('characterCreator')?.open||sheetBlocksMovement()||layoutEditor.active()||commandTransition)return;
  nearbyEnter(e);return;
 }
 if(esc){
  if(e.repeat){e.preventDefault();e.stopPropagation();return;}
  if(dismissRealmInterface()){e.preventDefault();e.stopPropagation();}
  return;
 }
 if(!talkActive&&!voiceOptions.hidden&&!['ArrowUp','ArrowDown','Home','End','Tab',' '].includes(e.key))showNearbyVoice();
},true);
// Pointer-operated controls need not hold focus after the deliberate action;
// keyboard users retain their normal Tab and Space navigation.
document.addEventListener('click',e=>{
 if(!mode||!e.isTrusted||e.detail===0||e.target.closest?.('#nearbyChat,dialog[open]:modal,.realm-pad-keyboard'))return;
 const control=e.target.closest?.('button,summary,input[type=checkbox],input[type=radio]');
 if(control&&document.activeElement===control)control.blur();
});
document.addEventListener('change',e=>{
 if(mode&&e.isTrusted&&e.target.matches?.('select:not(dialog[open]:modal select)')&&document.activeElement===e.target)e.target.blur();
});

function keydown(e){
 if(spectator){if(e.key==='Escape'&&!document.fullscreenElement){e.preventDefault();exitSpectator();}return;}
 if(rtsHud.handleKey(e))return;
 if(commandTransition){e.preventDefault();return;}
 if(layoutEditor.active()&&layoutEditor.key(e))return;
 if(e.isComposing||e.keyCode===229)return;
 if(elementalUI.keydown(e))return;
 if(mode&&spellMediaUI?.isEquipped()&&e.key===' '&&e.repeat&&!directHudInput(e.target)){e.preventDefault();return;}
 if(mode&&e.key===' '&&!e.synthetic&&!e.repeat&&!e.ctrlKey&&!e.altKey&&!e.shiftKey&&!e.metaKey&&!quickOpen()&&
    gameplayControlsFree()&&!e.target?.closest?.('button,input,textarea,select,summary,a,[contenteditable]')&&elementalAttackStart('key')){
  e.preventDefault();return;
 }
 if(mode&&e.key===' '&&e.repeat&&elementalPress?.from==='key'){e.preventDefault();return;}
 const inputKey=e.code||e.key;
 if(mode&&e.key.toLowerCase()==='q'&&!directHudInput(e.target)&&!e.ctrlKey&&!e.altKey&&!e.metaKey){
  e.preventDefault();if(!e.repeat)blockInput('key',true);return;
 }
 const walkKey=mode&&me().elementalChannel&&!realmChannelBlocksMotion(me())&&!e.ctrlKey&&!e.metaKey&&!e.altKey&&
  ['w','a','s','d','shift'].includes(e.key.toLowerCase());
 const activatesControl=!e.synthetic&&e.key===' '&&e.target?.closest?.('button,[role="button"],summary,a,input[type=checkbox],input[type=radio]');
 // Repeated Interact keystrokes are not movement or a decision to cancel.
 if(mode&&me().livestockHandling&&e.key.toLowerCase()==='e'&&!e.ctrlKey&&!e.altKey&&!e.metaKey&&!activatesControl&&!directHudInput(e.target)){
  e.preventDefault();return;
 }
 const key=e.key.toLowerCase();
 const gameplayPress=gameplayControlsFree()&&!e.ctrlKey&&!e.metaKey&&!e.altKey&&
  (['w','a','s','d','c','e',' ','h','r'].includes(key)||placing&&key==='b'||shiftSkillSlot(e)!==null||
   s.warPlanning===1&&!isRtsRules()&&!warControls()?.watch&&['z','f','g'].includes(key));
 if(interruptedKeys.has(inputKey)||gameplayPress&&!walkKey&&!activatesControl&&!directHudInput(e.target)&&interruptChannelFromInput()){
  if(!e.synthetic)interruptedKeys.add(inputKey);
  e.preventDefault();return;
 }
 if(activatesControl)return; // Space remains a deliberate keyboard activation for focused controls.
 if(mode&&!e.synthetic&&(e.ctrlKey||e.metaKey)&&!e.altKey&&
    gameplayControlsFree()&&!(!$('gameMenu').hidden&&!$('gameMenu').hasAttribute?.('data-hud-minimized'))&&
    !directHudInput(e.target)&&
    realmBrowserCombos.has(e.key.toLowerCase())){
  e.preventDefault();return;
 }
 if(layoutEditor.key(e))return;
 if(!e.synthetic&&e.target?.nodeType&&$('firstDayTutorial').contains(e.target)&&e.key==='Escape'){
  e.preventDefault();canvas.focus({preventScroll:true});return;
 }
 if(e.key==='Escape'&&dismissRealmInterface()){e.preventDefault();return;}
 if(talkActive&&chatPanel.contains(e.target))return;
 if(mode&&e.key==='Escape'&&!hudDock.sheetVisible()&&e.target!==$('characterCreator')&&!$('characterCreator')?.open){
  // Ask the browser to release first-person mouse lock before opening another screen.
  e.preventDefault();
  if(!e.repeat)escapeInRealm();
  return;
 }
 if(!mode||!gameplayControlsFree()||directHudInput(e.target)||me().rescue)return;
 if(e.ctrlKey||e.metaKey||e.altKey)return;
 const k=e.key.toLowerCase();
 if(perspectiveView()?.active&&['arrowup','arrowright','arrowdown','arrowleft'].includes(k)){
  e.preventDefault();if(!e.repeat)perspectiveHUD?.repeat({arrowup:'N',arrowright:'E',arrowdown:'S',arrowleft:'W'}[k]);return;
 }
 if(k==='c'){e.preventDefault();if(!e.repeat)void toggleSneak();return;}
 if(placing?.type==='furniture'&&['pageup','pagedown','arrowleft','arrowright','arrowup','arrowdown'].includes(k)&&furnitureAxisEnabled(placing)){
  e.preventDefault();
  if(k==='pageup'||k==='pagedown')adjustFurnitureHeight(k==='pageup'?1:-1);
  else {
   const step=e.shiftKey?.10:.025;
   nudgeFurniture(k==='arrowleft'?-step:k==='arrowright'?step:0,k==='arrowup'?-step:k==='arrowdown'?step:0);
  }
  return;
 }
 if(k==='r'&&placing){
  e.preventDefault();
  if(!e.repeat&&canRotatePlacement(placing)){
   rotatingPlacement=placing;
   turnPlacement(placing,(e.shiftKey?-1:1)*Math.PI/90);
  }
  return;
 }
 if(k==='shift'){
  sample(performance.now());shiftKeys.add(e.code||'Shift');
  if(drag?.button===0&&!drag.touch&&!drag.gatherConsumed&&!placing&&!e.repeat&&s.directed){
   const held=activeEarthTool(me()),xy=pointer??drag;
   drag=null;
   if(held==='pick'||held==='shovel'){earthPress={mode:held,x:xy.x,y:xy.y,first:true};pulseEarth(performance.now());}
  }
  return;
 }
 const skillSlot=shiftSkillSlot(e);
 if(skillSlot!==null){
  const focused=directHudInput(e.target)||directHudInput(document.activeElement)||criticalSheet()||$('characterCreator')?.open;
  if(!placing&&!quickOpen()&&!focused&&!e.repeat&&skillHud.useSlot(skillSlot))e.preventDefault();
  return;
 }
 // Toggle exactly one sheet per press, never while typing or placing.
 if(k==='x'&&!e.shiftKey&&!placing){e.preventDefault();if(!e.repeat)void toggleAttackMode();return;}
 const hudShortcut=k==='i'?'pack':k==='b'?'build':null;
 if(hudShortcut&&!placing){
  e.preventDefault();if(!e.repeat)toggleHudFromShortcut(hudShortcut);return;
 }
 if(k==='l'&&cam.fp&&!e.repeat){e.preventDefault();toggleLookLock();return;}
 if(k==='v'){
  if(placing||commandCamera||quickOpen()||hudDock.sheetVisible()||me().hp<=0||realmIsSoul(me()))return;
  const next=nextLearnedPerspective(perspectiveView(),selectedPerspective(),viewStyle==='flat'?'classic':'orthographic',s.time);
  if(next===null)return; // Nothing learned: V has no gameplay binding.
  e.preventDefault();
  if(e.repeat||perspectiveShortcutPending)return;
  const ticket={};
  perspectiveShortcutPending=ticket;
  void choosePerspective(next).finally(()=>{if(perspectiveShortcutPending===ticket)perspectiveShortcutPending=null;});
  return;
 }
 if(['arrowup','arrowdown','w','a','s','d','e','b','q','h','r',' ','1','2','3','c','g','f','escape'].includes(k))e.preventDefault();
 if(k==='arrowup'||k==='arrowdown')zoom(k==='arrowup'?1:-1);
 if('wasd'.includes(k)&&k.length===1){
  if(e.repeat&&!keys.has(k))return;
  if(e.target!==canvas&&e.target?.closest?.('button,summary,a,input[type=checkbox]'))canvas.focus({preventScroll:true});
  if(!movingInput()){walkFrames=0;walkMoved=0;walkPeak=0;}sample(performance.now());if(!e.synthetic&&!touchX&&!touchY)releaseTouchFacing();keys.add(k);}
 if(e.repeat)return;
 if(k==='e'&&!e.repeat)interact();
 if(k===' '&&!placing){if(e.synthetic)void attack(false,true);else startHeldAttack();return;}
 if(s.combatRules===2){
  if(k==='q')blockInput('key',true);
  if(k==='h')action({action:'spell',spell:'heal',...(['person','rescue'].includes(selected?.sel)?{target:selected.id}:{})});
  if(k==='r')action({action:'spell',spell:'shield'});
 }
 if(s.warPlanning===1&&!isRtsRules()&&!warControls()?.watch&&['z','f','g'].includes(k)&&!placing){
  e.preventDefault();
  if(k==='g'&&e.shiftKey)return;
  if(k==='z')return void action({action:'warPlanSelect',delta:e.shiftKey?-1:1});
  if(k==='f')return void action({action:'warPlanSwap'});
  return void action({action:'warPlanAdvance'});
 }
}
const touchControls=attachTouchControls({
 canvas,canPlay:()=>!!mode&&gameplayControlsFree()&&me().hp>0&&!me().rescue,
 canDouble:e=>!cam.fp&&!realmIsSoul(me())&&!placing&&!touchInspect&&(!s.teardowns||!Object.keys(s.teardowns).length||!teardownTarget(screen(e))?.job),
 pinchZoom(logRatio){
  if(cam.fp){cam.fp.fov=Math.max(.66,Math.min(1.39,cam.fp.fov-logRatio*.5));return;}
  // cam.f is logarithmic: match the scale change to the distance between fingers.
  const range=zoomRange();
  if(range>0){
   const before=cam.f;cam.f=Math.max(cam.commandTopDown?.58:0,Math.min(1,cam.f+logRatio/range));
   if(cam.f!==before)firstDay.mark('zoom');
  }
 },
 panCamera(x,y){if(cam.fp){cam.fp.yaw=(cam.fp.yaw+x*.006)%(2*Math.PI);cam.fp.pitch=Math.max(-1.42,Math.min(1.42,cam.fp.pitch-y*.005));return;}panByScreen(x,y);},
 sprintButton:$('touchSprint'),
 canSprint:()=>!!mode&&gameplayControlsFree()&&me().hp>0&&!me().rescue&&!realmIsSoul(me())&&(mode==='solo'||s.autoSprintVersion===1),
 toggleSprint(){sample(performance.now());setTouchSprint(!touchSprint);},
 sneakButton,
 canSneak:()=>!!mode&&!padDrivingTouch&&gameplayControlsFree()&&
  me().hp>0&&!me().rest&&!me().rescue&&!me().ghost&&!realmIsSoul(me())&&!me().soulChannel,
 toggleSneak(){void toggleSneak();},
 move(x,y){
  const held=touchX!==0||touchY!==0;
  sample(performance.now());touchX=x;touchY=y;
  if(x||y){touchOwnsFacing=true;pointer=null;}
  if(held&&!movingInput()){if(mode==='live')travel.stop();else if(mode==='solo')stopRealmStride(me());}
 },
 canHold:()=>!cam.fp&&!placing&&!realmIsSoul(me()),
 hold(e){
  const point=screen(e);
  if(!Number.isFinite(point.x+point.y)||!explored(me(),point.x,point.y)||!fogShown(cam.mist,point.x,point.y,2))return;
  const [q,r]=terrainHex(point.x,point.y),spot=hexCenter(q,r,TERRAIN_HEX_RADIUS);
  const tile={...spot,sel:'ground',label:'Terrain',forceTerrain:true};
  touchInspect=false;pointer=null;selected=tile;inspectTarget(tile,true);hud(true);
 },
 tap(e){if(cam.fp&&!placing){const pt=screen(e),picked=targetAt(pt);if(picked||pt.hit&&explored(me(),pt.x,pt.y)&&fogShown(cam.mist,pt.x,pt.y,2)){inspectTarget(inspectionAt(pt,picked)??picked??{sel:'ground',label:'Terrain',x:pt.x,y:pt.y,forceTerrain:true});hud(true);}return;}if(guardPickClick(e,'arrest'))return;touchOwnsFacing=true;pointer=null;drag={button:0,directTap:true,touchMap:true};mapRelease(e);},
 doubleTap(e){
  if(guardPickClick(e,'attack'))return;
  if(placing||touchInspect||realmIsSoul(me())||interruptChannelFromInput())return;
  if(guardKey||(!me().carryIce&&dropBodyWithAttack()))return;
  sample(performance.now());touchOwnsFacing=true;pointer=null;
  const p=me(),eye=mode==='live'&&localPose?{...p,...localPose}:p;
  const point=canvasPoint({x:e.clientX,y:e.clientY});
  // Use the player's plane, not the distant terrain behind the touch.
  const aim=pointerWorldAim(cam,eye,drawingRelief?realmVisualHeight(s,eye,.56):0,point.x,point.y,drawingRelief);
  if(!aim)return;
  pointer=null;localAim=aim;
  if(dropBodyWithAttack(aim))return;
  if(s.combatRules===2)void primaryCombat(aim);
  else{
   const foe=frontActor(eye,aim);
   if(foe)void action({action:'attack',target:foe.id,aim});
  }
 },
 });
 document.querySelectorAll('[data-touch-action]').forEach(button=>{
  button.onclick=()=>{
   const key=button.dataset.touchAction;interactiveMenu();
   if(key==='inspect'){if(!placing){touchInspect=true;hint('Hold a terrain hex for one second on touch, double-click with a mouse, or confirm with your controller.');}return;}
   if(key==='undoFlag'){if(isPolygonZone(placing)&&!placing.pending&&placing.points.length){placing.points.pop();hud();}return;}
   keydown({key,target:canvas,synthetic:true,preventDefault(){}});hud();
  };
 });
 resetTouch=()=>touchControls.reset();
 window.addEventListener('keydown',keydown);
 window.addEventListener('keydown',e=>{
  if(e.key!=='Escape'||e.defaultPrevented||e.isComposing||document.fullscreenElement!==document.documentElement)return;
  e.preventDefault();
  // When this wasn't an in-game shortcut, preserve dismissal for an
  // ordinary cancellable dialog without asking the browser to exit.
  if(e.repeat)return;
  const modal=document.querySelector('dialog[open]:modal');
  if(typeof modal?.requestClose==='function')modal.requestClose();
  else if(modal?.dispatchEvent(new Event('cancel',{cancelable:true})))modal.close();
 });
window.addEventListener('keyup',e=>{
 interruptedKeys.delete(e.code||e.key);
 if(e.code==='Space'||e.key===' '){heldAttack=null;finishArcheryHold('key');}
 if(elementalPress?.from==='key'&&(e.code==='Space'||e.key===' '))elementalAttackEnd('key');
 const k=e.key.toLowerCase();
 if(k==='r'&&rotatingPlacement){rotatingPlacement=null;e.preventDefault();return;}
 if(k==='shift'){sample(performance.now());shiftKeys.delete(e.code||'Shift');shiftKeys.delete('Shift');if(!shiftKeys.size)earthPress=null;return;}
 if(k==='q')blockInput('key',false);
 if(!keys.has(k))return;
 sample(performance.now());keys.delete(k);
 if(!movingInput()){if(mode==='live')travel.stop();else if(mode==='solo')stopRealmStride(me());}
});
window.addEventListener('blur',()=>{elementalAbortInput();cancelBlockTap();interruptedKeys.clear();earthPress=null;heldAttack=null;if(movingInput()||shiftKeys.size||guardKey||drag||rotatingPlacement)stopMotion();});
document.addEventListener('visibilitychange',()=>{if(document.hidden){cancelBlockTap();earthPress=null;heldAttack=null;if(movingInput()||shiftKeys.size||guardKey||drag||rotatingPlacement)stopMotion();}});
window.addEventListener('pagehide',()=>{clearTouchBlock();cancelIdleSoloSave();if(mode==='solo'){if(me().elementalChannel)applyRealm(s,role,{action:spellMediaUI?.isEquipped()?'spellMedia':'elemental',op:'interrupt'});if(me().archeryDraw)applyRealm(s,role,{action:'archeryDraw',op:'cancel',token:me().archeryDraw.token});put(KEY,s);}});
// Feed gamepad through the same motion buffer, actions and targeting as PC/touch.
function setPadMovement(x,y){
 const was=padX!==0||padY!==0;padX=x;padY=y;
 if(was&&!movingInput()){if(mode==='live')travel.stop();else if(mode==='solo')stopRealmStride(me());}
}
function clearPadInput(now,announce=false){
 if(padX||padY)sample(now);
 setPadMovement(0,0);if(guardInputs.has('gamepad'))blockInput('gamepad',false);
 if(announce){padOwnsCursor=false;padSprint=false;padAimLocked=false;padCursorMode=false;padCursor=null;padMenus.closeTyping();reticle.hidden=true;}
}
function pointForPad(){
 const b=canvas.getBoundingClientRect(),aim=padCursor??[.5,.5];
 return {clientX:b.left+b.width*aim[0],clientY:b.top+b.height*aim[1],button:0};
}
function padClick(){
 if(cam.fp?!placing:!padCursor)return void interact();
 drag={button:0,directTap:true,gamepad:true};mapRelease(pointForPad());pointer=null;
}
function pollRealmGamepad(now){
 if(commandCamera||commandTransition)return;
 const dt=Math.min(.06,Math.max(0,(now-padAt)/1000));padAt=now;
 const creator=$('characterCreator'),origins=$('originPicker');
 const focused=document.activeElement,menu=$('gameMenu');
 const root=origins?.open?origins:creator?.open?creator:sheetBlocksMovement()?hudSheet:!mode?$('lobby'):
  hudDock.sheetVisible()&&hudSheet.contains(focused)?hudSheet:
  quickOpen()&&menu.contains(focused)?menu:spellMediaUI?.root&&!spellMediaUI.root.hidden&&spellMediaUI.root.contains(focused)?spellMediaUI.root:!elementalUI.elementalRoot.hidden&&elementalUI.elementalRoot.contains(focused)?elementalUI.elementalRoot:firstDay.focused()?$('firstDayTutorial'):null;
 if(root!==padScope){padScope=root;padMovementNeedsCenter=true;padGuardNeedsRelease=true;}
 const state=realmPad.poll(now,!document.hidden&&document.hasFocus());
 const ready=!!state?.ready;
 const padState=ready?'ready':state?'neutral':'inactive';
 if(canvas.dataset.gamepad!==padState)canvas.dataset.gamepad=padState;
 if(!ready){
  if(elementalPress?.from==='pad'&&!state)elementalAbortInput();
  clearPadInput(now,!state&&padReady);padReady=!!state;reticle.hidden=true;
  if(!state&&padDrivingTouch){padDrivingTouch=false;touchControls.refreshActions();}
  return;
 }
 padReady=true;
 if(!padDrivingTouch&&(state.move.some(Boolean)||state.look.some(Boolean)||Object.values(PAD).some(state.pushed))){
  padDrivingTouch=true;touchControls.refreshActions();
 }
 if(elementalPress?.from==='pad'&&!state.down(PAD.attack))elementalAttackEnd('pad');
 if(layoutEditor.pad(state,dt,PAD)){clearPadInput(now);reticle.hidden=true;return;}
 if(state.look.some(x=>x!==0)||state.navigate&&root||padActivityButtons.some(state.pushed))padOwnsCursor=true;
 if(!root&&!touchX&&!touchY&&(state.look.some(Boolean)||state.move.some(Boolean)||state.pushed(PAD.attack)))releaseTouchFacing();
 if(state.move[0]===0&&state.move[1]===0)padMovementNeedsCenter=false;
 if(!state.down(PAD.guard))padGuardNeedsRelease=false;
 if(root===spellMediaUI?.root){
  clearPadInput(now);reticle.hidden=true;
  if(state.pushed(PAD.back)){canvas.focus({preventScroll:true});return;}
  if(state.pushed(PAD.guard)){spellMediaUI.queueSelected();return;}
  if(state.pushed(PAD.attack)){spellMediaUI.cast();return;}
  padMenus.update(state,root);return;
 }
 if(root===elementalUI.elementalRoot){
  clearPadInput(now);
  reticle.hidden=true;
  if(state.pushed(PAD.back)){canvas.focus({preventScroll:true});return;}
  if(state.pushed(PAD.guard)){blockInput('gamepad',true);return;}
  if(state.pushed(PAD.attack)){elementalAttackStart('pad');return;}
  padMenus.update(state,root);return;
 }
 if(root){
  clearPadInput(now);
  reticle.hidden=true;
  if(padMenus.update(state,null))return;
  if(root===hudSheet&&dialogContext?.which==='special'&&(state.pushed(PAD.zoomIn)||state.pushed(PAD.zoomOut))){specialZoomCenter(state.pushed(PAD.zoomIn)?1.25:.8);return;}
  if(root===hudSheet&&!sheetBlocksMovement()&&!directHudInput(focused)&&!placing){
   if(state.pushed(PAD.inventory)){toggleHudFromShortcut('pack');return;}
  }
  if(state.pushed(PAD.back)||state.pushed(PAD.menu)){
   if(root===origins){$('originPickerBack').click();return;}
   if(root===creator){$('characterCreatorBack').click();return;}
   if(root===hudSheet){
    if(sheetBlocksMovement())return;
    if(state.pushed(PAD.menu)){canvas.focus({preventScroll:true});return;}
    if(!$('menuBack').hidden)$('menuBack').click();else $('dialog').close();
    return;
   }
   if(root===$('gameMenu')){interactiveMenu(false,true);return;}
   if(root===$('firstDayTutorial')){canvas.focus({preventScroll:true});if(state.pushed(PAD.menu))interactiveMenu(true);return;}
   if(state.pushed(PAD.menu)&&mode){interactiveMenu(true);return;}
  }
  padMenus.update(state,root);
  return;
 }
 if(!mode||me().hp<=0||me().rescue){clearPadInput(now);return;}
 if(talkActive){clearPadInput(now);if(state.pushed(PAD.back))closeTalkOverlay(true);return;}
 if(!gameplayControlsFree()){clearPadInput(now);return;}
 if(state.pushed(PAD.menu)){
  if(hudDock.sheetVisible())$('hudMinimizeSheet').focus({preventScroll:true});else interactiveMenu(true);
  return;
 }
 const buttons=state.pushed(PAD.attack)&&me().elementalChannel?.focus!=='grimoire'||
  state.pushed(PAD.accept)&&!me().livestockHandling||state.pushed(PAD.down)&&!placing&&!realmIsSoul(me());
 if((buttons||!padMovementNeedsCenter&&state.move.some(Boolean)&&realmChannelBlocksMotion(me()))&&interruptChannelFromInput()){
  padMovementNeedsCenter=true;padGuardNeedsRelease=true;clearPadInput(now);return;
 }
 if(state.pushed(PAD.back)){
  keydown({key:'Escape',target:canvas,synthetic:true,preventDefault(){}});
  padCursorMode=false;padCursor=null;reticle.hidden=true;return;
 }
 // The controller can focus the already-enabled checklist without toggling it.
 if(!placing&&state.pushed(PAD.up)&&!$('firstDayTutorial').hasAttribute('data-hud-minimized')&&firstDay.focus()){clearPadInput(now);return;}
 if(furnitureAxisEnabled(placing)){
  if(state.pushed(PAD.up))adjustFurnitureHeight(1);
  if(state.pushed(PAD.down))adjustFurnitureHeight(-1);
  if(state.pushed(PAD.left)||state.pushed(PAD.right))turnPlacement(placing,(state.pushed(PAD.left)?-1:1)*Math.PI/12);
 }else if(state.pushed(PAD.down)&&!realmIsSoul(me()))void toggleSneak();
 if(state.pushed(PAD.sprint)&&!realmIsSoul(me())){
  if(mode==='solo'||s.autoSprintVersion===1){padSprint=!padSprint;hint(padSprint?'Controller sprint on · starts at 25 stamina.':'Controller sprint off.');}
 }
 if(state.pushed(PAD.cursor)&&!cam.fp){
  padCursorMode=!padCursorMode;padCursor=null;
 }
 if(state.pushed(PAD.zoomOut))zoom(-1);
 if(state.pushed(PAD.zoomIn))zoom(1);
 if(state.pushed(PAD.inventory)){
  if(isPolygonZone(placing)){if(!placing.pending&&placing.points.length){placing.points.pop();hud(true);}}
  else if(!placing){toggleHudFromShortcut('pack');return;}
 }
 if(state.pushed(PAD.spells)){
  if(isPolygonZone(placing))void interact();
  else if(furnitureAxisEnabled(placing))adjustFurnitureHeight(0);
  else if(!placing){void toggleAttackMode();return;}
 }
 // Only a developer with an unlocked view can enter first person. Once enabled,
 // the pad can drive it without a mouse pointer lock.
 const [lx,ly]=state.look,look=Math.hypot(lx,ly)>.001;
 if(look)padAimLocked=true;
 if(cam.fp&&look){
  cam.fp.yaw=(cam.fp.yaw+lx*2.8*dt)%(2*Math.PI);
  cam.fp.pitch=Math.max(-1.42,Math.min(1.42,cam.fp.pitch-ly*2.15*dt));pointer=null;
  localAim=[Math.cos(cam.fp.yaw),Math.sin(cam.fp.yaw)];
 }else if(!cam.fp&&padOwnsCursor&&(padCursorMode||placing)){
  if(!padCursor||!!placing!==padWasPlacing)padCursor=[.5,.5];
  padCursor=[Math.max(.025,Math.min(.975,padCursor[0]+lx*.72*dt)),Math.max(.04,Math.min(.96,padCursor[1]+ly*.88*dt))];
  const e=pointForPad();pointer={x:e.clientX,y:e.clientY};
  if(placing){cursor=screen(e);if(look)followFurniturePointer(cursor);}
  reticle.style.left=(canvas.offsetLeft+canvas.clientWidth*padCursor[0])+'px';
  reticle.style.top=(canvas.offsetTop+canvas.clientHeight*padCursor[1])+'px';reticle.hidden=false;
 }else{
  reticle.hidden=true;padCursor=null;
  if(look){
   pointer=null;
   const q=drawingRelief?screenShift3d(cam,lx,ly):{x:lx,y:ly};localAim=realmMotionVector(q.x,q.y);
  }else if((state.move[0]||state.move[1])&&!localAim){
   pointer=null;
   const [u,v]=state.move,q=drawingRelief?screenShift3d(cam,u,v):{x:u,y:v};localAim=realmMotionVector(q.x,q.y);
  }
 }
 padWasPlacing=!!placing;
 sample(now);setPadMovement(...(padMovementNeedsCenter?[0,0]:state.move));
 const guarding=!placing&&!padGuardNeedsRelease&&state.down(PAD.guard);
 if(guarding!==guardInputs.has('gamepad'))blockInput('gamepad',guarding);
 if(rangedMouseHold?.from==='pad'&&!state.down(PAD.attack))finishArcheryHold('pad');
 if(state.pushed(PAD.accept)&&!me().livestockHandling)padClick();
 else if(state.pushed(PAD.attack)&&!placing&&!dropBodyWithAttack()&&!elementalAttackStart('pad')&&!beginArcheryHold('pad'))void primaryAction(padCursor?targetAt(screen(pointForPad())):null);
}
window.addEventListener('blur',()=>{realmPad.reset();clearPadInput(performance.now());reticle.hidden=true;});
document.addEventListener('keydown',e=>{
 // Some console browsers expose gamepad buttons as navigation keys too.
 // Do not suppress actual keyboard, mouse or touch events.
 if(padReady&&typeof e.key==='string'&&e.key.startsWith('Gamepad'))e.preventDefault();
},true);
function zoomMinimum(){return s.settlementGen>=3?Math.min(1.05,cam.w/800):Math.min(2.0,cam.w/270);}
function zoomRange(){return Math.log(Math.max(36,Math.min(cam.w/5.3,cam.h/3.5))/zoomMinimum());}
function zoomScale(){return zoomMinimum()*Math.exp(zoomRange()*cam.f);
}
function updatePerformanceReadout(){
 const el=$('performanceReadout');if(el)el.textContent='This browser: '+Math.round(fps)+' FPS · '+frameMs.toFixed(1)+' ms drawing · peak '+maxFrameMs.toFixed(0)+' ms'+(mode==='solo'?' · '+simMs.toFixed(1)+' ms world step (peak '+maxSimMs.toFixed(0)+' ms)':'')+(mode==='live'?' · '+Math.round(rtt)+' ms game reply (not network ping) · '+Math.round(replyTransfer)+' ms reading body · '+replyDecode.toFixed(1)+' ms parsing'+
  (Number.isFinite(serverWork.realm)?' · '+Math.round(serverWork.realm)+' ms host work'+
   (Number.isFinite(serverWork.save)?', including '+Math.round(serverWork.save)+' ms saving':'')+
   (Number.isFinite(serverWork.frame)?' and '+Math.round(serverWork.frame)+' ms preparing state':''):''):'')+(walkFrames?' · last walk '+walkMoved+'/'+walkFrames+' frames moved, largest step '+walkPeak.toFixed(2)+' tiles':'');
}
// Keep serialization out of the same callback as a simulation step and
// paint. It still writes the same realm to the same local storage key;
// explicit saves and pagehide remain synchronous.
let idleSoloSave=null;
function cancelIdleSoloSave(){
 if(idleSoloSave!==null)window.cancelIdleCallback?.(idleSoloSave);
 idleSoloSave=null;
}
function queueSoloSave(t){
 if(t-lastSave<=4500||idleSoloSave!==null)return;
 const realm=s,scope=thoughtSession;
 const write=()=>{
  idleSoloSave=null;
  if(mode!=='solo'||s!==realm||scope!==thoughtSession)return;
  lastSave=performance.now();
  if(!put(KEY,s))hint('This browser is out of space for the solo save.');
 };
 if(typeof window.requestIdleCallback==='function')idleSoloSave=window.requestIdleCallback(write,{timeout:850});
 else write();
}
let classicPrimeAt=0;
let prev=performance.now(),spill=0;
const previewPalette={ok:['#54ce7024','#7fe99591'],bad:['#e8535625','#f37a7a94'],okHover:['#57ed7050','#b6f9b0'],badHover:['#ed4b4f50','#ffb0a3']};
let placementPreview=null;
function enterStarterPlacement(zone){
 cursor=null;placementPreview=null;
 beginBuildPlacement({type:'tent',angle:0,civicHome:true,zone});
 hint('Place at least half your Tent inside the outlined residential area. Clear, supply and build it to receive your deed.');
}
function roadChoice(plan,pt){
 return {flag:plan.id,kind:plan.kind,tier:plan.tier,sx:plan.start?.x,sy:plan.start?.y,x:pt.x,y:pt.y};
}
function inspectPlacement(plan,pt){
 const p=me();
 if(plan.type==='fortification')return inspectFortConstruction(s,p,plan.fortType,pt.x,pt.y);
 if(plan.type==='road'){
  if(plan.start)return inspectRoadPlacement(s,p,roadChoice(plan,pt));
  return inspectRoadStart(s,p,roadChoice(plan,pt));
 }
 return inspectStructurePlacement(s,p,plan.type,pt.x,pt.y,plan.angle,true,plan.civicHome===true);
}
function placementCandidates(plan){
 // Keep both render modes readable at a distance. The seven-tile building
 // range fits in this viewport; longer routes retain a full traced preview.
 const p=me(),r=plan.type==='road'?14:9,u=Math.floor(plan.heightOnly?p.x:cam.x),v=Math.floor(plan.heightOnly?p.y:cam.y);
 const key=[s.mapRevision,p.fogRevision,Math.floor(s.time*3),Math.round(p.x*4),Math.round(p.y*4),u,v,Math.floor(cam.x),Math.floor(cam.y),Math.round(cam.scale),Number(drawingRelief)].join('/');
 if(placementPreview?.world===s&&placementPreview.plan===plan&&placementPreview.key===key)return placementPreview;
 const visible=[];
 const span=Math.min(r,Math.ceil(Math.max(cam.w,cam.h)/Math.max(1,cam.scale)*.71)+2);
 const coarse=new Map(),spanFine=Math.min(span,plan.type==='road'?9:6);
 for(const tile of hexesOverRect(u-spanFine,v-spanFine,u+spanFine,v+spanFine,TERRAIN_HEX_RADIUS)){
  const {x,y}=tile,i=Math.floor(x),j=Math.floor(y);
  if(!explored(p,x,y)||plan.heightOnly&&!fogShown(cam.mist,x,y,1))continue;
  const q=mapPoint(x,y);
  if(q.behind||q.x<-cam.scale||q.y<-cam.scale||q.x>cam.w+cam.scale||q.y>cam.h+cam.scale)continue;
  // Use a cheap shared advisory placement color at this zoom. The exact
  // float position and rotation are checked again under the pointer.
  const key=cellKey(i,j);
  if(!plan.heightOnly&&!coarse.has(key))coarse.set(key,plan.type==='road'?
   inspectRoadTile(s,p,roadChoice(plan,{x,y}),i,j):inspectStructurePlacement(s,p,plan.type,i+.5,j+.5,undefined,false,plan.civicHome===true));
  visible.push({...tile,ok:coarse.get(key)?.ok,height:reliefHeight(s,x,y)/reliefVertical(s)});
 }
 placementPreview={world:s,plan,key,visible,targetKey:null,info:null};
 return placementPreview;
}
let structurePlacementPreview=null;
const lotOrange=['rgba(248,143,40,.10)','rgba(255,194,104,.10)'];
function structurePreviewAt(plan,pt,p){
 const radius=structureRadius(s,plan.type);
 const key=[plan.type,pt.x,pt.y,plan.angle,radius,s.mapRevision,p.fogRevision,
  Math.round(p.x*8),Math.round(p.y*8),Math.floor(s.time*3)].join('/');
 const last=structurePlacementPreview;
 if(last?.s===s&&last.plan===plan&&last.key===key)return last;
 const tiles=last?.plan===plan&&last.x===pt.x&&last.y===pt.y&&last.radius===radius?last.tiles:
  constructionLotHexes({x:pt.x,y:pt.y,radius});
 const info=inspectPlacement(plan,pt);
 return structurePlacementPreview={s,plan,key,tiles,info,x:pt.x,y:pt.y,radius};
}
function drawConstructionHeading(b,palette,arrowOnly=false){
 const h=roomBounds(b),shape=architectureOutline(b),c=Math.cos(b.angle),v=Math.sin(b.angle);
 const xy=(u,w)=>mapPoint(b.x+u*c-w*v,b.y+u*v+w*c,.10);
 const outline=shape.map(([u,w])=>xy(u,w));
 if(!outline.length||outline.some(q=>q.behind))return;
 ctx.fillStyle=palette[0];ctx.strokeStyle=palette[1];ctx.lineWidth=1.7;
 if(!arrowOnly){
  ctx.setLineDash([4,3]);ctx.beginPath();outline.forEach((q,i)=>i?ctx.lineTo(q.x,q.y):ctx.moveTo(q.x,q.y));
  ctx.closePath();ctx.fill();ctx.stroke();ctx.setLineDash([]);
 }
 const a=xy(h.w,0),z=xy(h.w+.44,0),l=xy(h.w+.24,-.14),r=xy(h.w+.24,.14);
 if([a,z,l,r].some(q=>q.behind))return;
 ctx.beginPath();ctx.moveTo(a.x,a.y);ctx.lineTo(z.x,z.y);ctx.lineTo(l.x,l.y);ctx.moveTo(z.x,z.y);ctx.lineTo(r.x,r.y);ctx.stroke();
}
function constructionPlacementFrame(p,hudless,now){
 if(hudless||!mode||(!placing&&cam.scale<8&&!cam.fp))return null;
 const plan=placing,point=plan&&Object.hasOwn(BUILD,plan.type)?(cam.fp?screen({}):pointer?screen({clientX:pointer.x,clientY:pointer.y}):cursor)??p:null;
 const preview=point&&explored(p,point.x,point.y)?structurePreviewAt(plan,point,p).info:null;
 const targets=new Map();
 const chart=q=>explored(p,q.x,q.y)&&fogShown(cam.mist,q.x,q.y,2);
 for(const q of nearbyConstructionBlockers(s,p))if(chart(q))targets.set(q.kind+'/'+(q.id??q.key),{...q,alpha:.38*(1-Math.cos(now*.0042))});
 for(const q of preview?.blockers??[])if(chart(q))targets.set(q.kind+'/'+(q.id??q.key),{...q,alpha:.88});
 const nodes=new Map(),props=new Map(),roads=[];
 for(const q of targets.values()){if(q.key)nodes.set(q.id??q.key,q);else if(q.kind==='furniture')props.set(q.id,q);else roads.push(q);}
 const ghost=preview?.ghost;
 const factionColor=plan?.type==='flag'&&/^#[0-9a-f]{6}$/i.test(plan.factionColor??'')?plan.factionColor:null;
 return {ghost:ghost&&factionColor?{...ghost,factionColor}:ghost??null,valid:preview?.ok??false,nodes,props,roads};
}
function drawConstructionRoadMarks(marks){
 if(!marks?.roads.length)return;
 ctx.save();try{
  for(const q of marks.roads){
   let polygon=q.corners;
   if(!polygon&&q.a&&q.b){
    const dx=q.b.x-q.a.x,dy=q.b.y-q.a.y,k=q.w*.5/Math.hypot(dx,dy),x=dy*k,y=-dx*k;
    polygon=[{x:q.a.x+x,y:q.a.y+y},{x:q.b.x+x,y:q.b.y+y},{x:q.b.x-x,y:q.b.y-y},{x:q.a.x-x,y:q.a.y-y}];
   }
   if(!polygon)polygon=Array.from({length:12},(_,i)=>({x:q.x+q.w*.5*Math.cos(i*Math.PI/6),y:q.y+q.w*.5*Math.sin(i*Math.PI/6)}));
   const points=polygon.map(p=>mapPoint(p.x,p.y,.09));if(points.some(p=>p.behind))continue;
   ctx.globalAlpha=q.alpha;ctx.fillStyle='#fa2828';ctx.beginPath();
   points.forEach((p,i)=>i?ctx.lineTo(p.x,p.y):ctx.moveTo(p.x,p.y));ctx.closePath();ctx.fill();
  }
 }finally{ctx.restore();}
}
function drawPlacement(plan,pt){
 if(plan.type==='dmPoint'){
  if(pt&&Number.isFinite(pt.x+pt.y)){const q=mapPoint(pt.x,pt.y,.12);if(!q.behind){
   ctx.save();ctx.strokeStyle='#f4cb69';ctx.lineWidth=2;ctx.beginPath();ctx.arc(q.x,q.y,12,0,Math.PI*2);ctx.moveTo(q.x-18,q.y);ctx.lineTo(q.x+18,q.y);ctx.moveTo(q.x,q.y-18);ctx.lineTo(q.x,q.y+18);ctx.stroke();ctx.fillStyle='#ffefb8';ctx.font='bold 12px sans-serif';ctx.textAlign='center';ctx.fillText(pt.x.toFixed(1)+', '+pt.y.toFixed(1),q.x,q.y-23);ctx.restore();
  }}return;
 }
 if(plan.type==='musterGate'){
  for(const [side,g] of Object.entries(warControls()?.camp?.gates??{}))if(g.built){
   const q=mapPoint(g.x,g.y,.68);if(q.behind)continue;
   ctx.save();ctx.lineWidth=2;ctx.strokeStyle='#ffdc81';ctx.fillStyle='#251a15';
   ctx.beginPath();ctx.arc(q.x,q.y,9,0,Math.PI*2);ctx.fill();ctx.stroke();
   ctx.fillStyle='#ffedab';ctx.font='bold 12px system-ui';ctx.textAlign='center';ctx.fillText(side+' gate',q.x,q.y-13);ctx.restore();
  }
  return;
 }
 const z=cam.scale,xy=mapPoint,p=me();
 const paintHex=(q,r,palette,outlineOnly=false)=>{
  const samples=hexCorners(q,r,TERRAIN_HEX_RADIUS);
  const corners=samples.map(({x,y})=>drawingRelief?reliefProject(cam,x,y,reliefHeight(s,x,y)+.035):xy(x,y));
  ctx.fillStyle=palette[0];ctx.strokeStyle=palette[1];ctx.beginPath();
  if(cam.fp&&corners.some(q=>q.behind))return;
  corners.forEach((q,i)=>{if(i)ctx.lineTo(q.x,q.y);else ctx.moveTo(q.x,q.y);});
  ctx.closePath();if(!outlineOnly)ctx.fill();ctx.stroke();
 };
 const paint=(x,y,palette,outlineOnly=false)=>paintHex(...terrainHex(x+.5,y+.5),palette,outlineOnly);
 const marker=(p,opacity=1)=>{
  const q=xy(p.x,p.y,.11);if(q.behind)return;
  ctx.globalAlpha=opacity;ctx.strokeStyle='#f0c471';ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(q.x,q.y);ctx.lineTo(q.x,q.y-19);ctx.stroke();
  ctx.fillStyle='#efb95b';ctx.beginPath();ctx.moveTo(q.x,q.y-19);ctx.lineTo(q.x+11,q.y-16);ctx.lineTo(q.x,q.y-11);ctx.closePath();ctx.fill();ctx.globalAlpha=1;
 };
 const drawHeightLabels=area=>{
  if(z>=19){
   ctx.font=Math.min(11,Math.max(7,z*.26))+'px monospace';ctx.textAlign='center';ctx.textBaseline='middle';
   ctx.fillStyle='#fff9df8a';
   for(const t of area){const q=xy(t.x,t.y,.13);if(!q.behind)ctx.fillText(t.height.toFixed(2),q.x,q.y);}
  }
 };
 ctx.save();
 const zone=plan.civicHome&&(realmCivicHomeAdvice(s,p)?.zone??plan.zone);
 if(zone){
  ctx.strokeStyle='#e9c77e';ctx.lineWidth=2;ctx.setLineDash([5,4]);ctx.beginPath();
  let connected=false;
  for(let i=0;i<=72;i++){
   const a=i*Math.PI/36,x=zone.x+zone.radius*Math.cos(a),y=zone.y+zone.radius*Math.sin(a),point=xy(x,y,.12);
   if(point.behind||!explored(p,x,y)){connected=false;continue;}
   if(connected)ctx.lineTo(point.x,point.y);else ctx.moveTo(point.x,point.y);
   connected=true;
  }
  ctx.stroke();ctx.setLineDash([]);
  if(explored(p,zone.x,zone.y)){
   marker(zone);
   const pin=xy(zone.x,zone.y,.12);
   if(!pin.behind){ctx.font='bold 12px sans-serif';ctx.fillStyle='#f2d394';ctx.textAlign='center';ctx.fillText('Residential area',pin.x,pin.y-24);}
  }
 }
 if(plan.type==='workedRoad'){
  if(pt&&Number.isFinite(pt.x+pt.y)&&explored(p,pt.x,pt.y)&&fogShown(cam.mist,pt.x,pt.y,2)){
   const [q,r]=terrainHex(pt.x,pt.y),already=workedRoadHex(s,q,r);
   const valid=!already&&distance(p,pt)<=2.15&&!(s.fineSnow?.[hexKey(q,r)]>0);
   ctx.lineWidth=2;paintHex(q,r,valid?previewPalette.okHover:previewPalette.badHover);
  }
 }else if(plan.type==='teardown'&&plan.kind==='road'&&pt&&Number.isFinite(pt.x+pt.y)&&workedRoadHex(s,...terrainHex(pt.x,pt.y))){
  plan.previewReason='Shovel out the worked layer';
  if(explored(p,pt.x,pt.y)){
   ctx.lineWidth=2;paintHex(...terrainHex(pt.x,pt.y),distance(p,pt)<=2.15&&activeEarthTool(p)==='shovel'?previewPalette.okHover:previewPalette.badHover);
  }
 }else if(plan.type==='teardown'){
  const t=teardownTarget(pt,plan.kind);
  const info=t&&inspectTeardown(s,p,teardownPayload('scheduleTeardown',t));
  plan.previewReason=t?(t.job?'Already marked · '+teardownJobText(t.job):info.ok?t.label:info.reason):null;
  if(t){
   const palette=t.job?['#e8ad3922','#f2c571']:info.ok?previewPalette.okHover:previewPalette.badHover;
   ctx.lineWidth=2;
   if(t.kind==='road')paint(t.x,t.y,palette);
   else drawConstructionHeading({...t.site,angle:t.site.angle??(t.site.facing??0)*Math.PI/2},palette);
  }
 }else if(plan.type==='devPlayerMove'){
  if(pt&&Number.isFinite(pt.x+pt.y))marker(pt);
 }else if(plan.type==='soulVessel'){
  if(pt&&explored(p,pt.x,pt.y)&&fogShown(cam.mist,pt.x,pt.y,2)){
   const q=xy(pt.x,pt.y,.16),v=Math.max(5,z*.25);
   if(!q.behind){ctx.strokeStyle='#b9e4ff';ctx.fillStyle='#a9d9f744';ctx.lineWidth=2;ctx.beginPath();
    ctx.moveTo(q.x,q.y-v);ctx.lineTo(q.x+v,q.y);ctx.lineTo(q.x,q.y+v);ctx.lineTo(q.x-v,q.y);ctx.closePath();ctx.fill();ctx.stroke();}
  }
 }else if(plan.type==='furniture'){
  const candidate=furnitureCandidate(plan,pt);
  if(!candidate)return;
  const {target,info}=candidate;
  plan.previewReason=info.reason;
  const b=s.buildings[p.inside],item=FURNITURE_ITEMS[plan.item];
  if(item&&explored(p,target.x,target.y)&&fogShown(cam.mist,target.x,target.y,2)){
   const ghost={...(info.fixture??(b?furniturePreview(b,plan.item,0,0):item)),kind:item.kind,x:info.mounted?.x??target.x,y:info.mounted?.y??target.y,
    angle:info.mounted?info.worldAngle:plan.angle??0,worldZ:info.worldZ,building:b?.id,story:houseLevel(p),valid:info.ok};
   if(drawingRelief&&!cam.fp&&!b){
    ctx.lineWidth=.85;
    for(const t of wayfarerLotHexes(ghost,true))if(explored(p,t.x,t.y)&&fogShown(cam.mist,t.x,t.y,1))
     paintHex(t.q,t.r,info.ok?lotOrange:['#ff584819','#ff9c8f90']);
   }
   drawFurnitureGhost(ctx,s,cam,ghost,drawingRelief);
  }
 }else if(plan.heightOnly){
  if(z>=12){
   const {visible}=placementCandidates(plan);ctx.lineWidth=.6;
   for(const t of visible)paintHex(t.q,t.r,['#0000','#fff9df35'],true);
   drawHeightLabels(visible);
  }
 }else if(isPolygonZone(plan)){
  const points=plan.points,livestock=plan.type==='livestockZone',next=pt&&(livestock?pt:{x:Math.floor(pt.x)+.5,y:Math.floor(pt.y)+.5});
  if(points.length){
   ctx.strokeStyle=livestock?'#9fe0b4':'#f2cb81';ctx.fillStyle=livestock?'#51af7638':'#ebaf5038';ctx.lineWidth=2;ctx.setLineDash([5,4]);ctx.beginPath();
   points.forEach((p,i)=>{const q=xy(p.x,p.y);if(i)ctx.lineTo(q.x,q.y);else ctx.moveTo(q.x,q.y);});
   if(points.length>=3){ctx.closePath();ctx.fill();}
   ctx.stroke();ctx.setLineDash([]);
   points.forEach(p=>marker(p));
   if(next){const q=xy(points.at(-1).x,points.at(-1).y),v=xy(next.x,next.y);ctx.lineWidth=1;ctx.setLineDash([3,4]);ctx.beginPath();ctx.moveTo(q.x,q.y);ctx.lineTo(v.x,v.y);ctx.stroke();ctx.setLineDash([]);}
  }
  if(next)marker(next,.58);
 }else if(plan.type==='fortification'){
  const q=pt&&inspectPlacement(plan,pt);
  const w=q?.w;plan.previewReason=q?.reason??null;
  if(w){
   const a=xy(w.a.x,w.a.y,.08),b=xy(w.b.x,w.b.y,.08);
   ctx.lineWidth=Math.max(4,z*.24);ctx.strokeStyle=q.ok?'#b6f9b0':'#ff98a0';
   ctx.beginPath();ctx.moveTo(a.x,a.y);ctx.lineTo(b.x,b.y);ctx.stroke();
   if(plan.fortType==='stair'&&q.ok){
    const step=fortStair(w,q.side),foot=xy(step.foot.x,step.foot.y,.08),top=xy(step.top.x,step.top.y,.08);
    ctx.setLineDash([4,3]);ctx.beginPath();ctx.moveTo(top.x,top.y);ctx.lineTo(foot.x,foot.y);ctx.stroke();ctx.setLineDash([]);
   }
  }
 }else if(plan.type==='wall'){
  const a=plan.start??pt??p;
  ctx.strokeStyle='#ffd28b';ctx.fillStyle='#ffd28b60';ctx.setLineDash([6,5]);ctx.lineWidth=2;
  if(pt&&plan.start&&distance(a,pt)<160){
   for(const w of placementWallRun(s,a,pt)){
    const A=xy(w.a.x,w.a.y),B=xy(w.b.x,w.b.y);
    ctx.lineWidth=Math.max(3,z*.22);ctx.beginPath();ctx.moveTo(A.x,A.y);ctx.lineTo(B.x,B.y);ctx.stroke();
    ctx.fillRect(A.x-3,A.y-3,6,6);ctx.fillRect(B.x-3,B.y-3,6,6);
   }
  }else {const q=xy(a.x,a.y);ctx.strokeRect(q.x-5,q.y-5,10,10);}
 }else if(Object.hasOwn(BUILD,plan.type)){
  const target=pt??p;
  if(Number.isFinite(target.x+target.y)&&explored(p,target.x,target.y)){
   const {info,tiles}=structurePreviewAt(plan,target,p);
   plan.previewReason=info.reason??(info.blockers?.length?'Valid site · supplies can be unloaded now; clear red obstructions before labor.':'Valid site');
   const q=info.quote;if(info.ok&&q&&plan.type!=='flag'&&s.settlementResearchVersion===1)
    plan.previewReason+=(q.tier>0?' · Level '+q.tier:'')+' · '+(s.freePlay===true?'Free Play':showQty(q.cost)+(q.labor?' · '+q.labor+' s labor':''));
   ctx.lineWidth=.9;
   for(const t of tiles)if(explored(p,t.x,t.y))paintHex(t.q,t.r,drawingRelief&&!cam.fp&&!info.ok?['#ff584819','#ff9c8f90']:lotOrange);
   if(info.ghost&&plan.type!=='flag'&&plan.type!=='well')drawConstructionHeading(info.ghost,['#0000','#ffe6a4'],true);
  }else plan.previewReason='Choose a charted site on the map.';
  if(terrainHeightsOn&&z>=19)drawHeightLabels(placementCandidates(terrainHeightPlan).visible);
 }else{
  const grid=placementCandidates(plan),area=grid.visible;
  ctx.lineWidth=.6;
  for(const t of area)paintHex(t.q,t.r,previewPalette[t.ok?'ok':'bad']);
  const target=pt??p,x=Math.floor(target.x),y=Math.floor(target.y),key=[target.x,target.y,plan.angle].join(',');
  if(grid.targetKey!==key){grid.targetKey=key;grid.info=inspectPlacement(plan,target);}
  const info=grid.info,palette=previewPalette[info.ok?'okHover':'badHover'];
  plan.previewReason=info.reason??(info.clearance?'Valid site · clear nearby '+display(info.clearance.kind).toLowerCase()+' before building.':null);
  ctx.lineWidth=1.25;
  if(plan.type==='road'){
   if(plan.start){
    const covered=new Map();
    for(const t of info.cells??[])for(const h of t.hexes??[]){
     const k=hexKey(h.q,h.r),prior=covered.get(k);
     covered.set(k,{...h,ok:t.ok&&prior?.ok!==false});
    }
    for(const h of covered.values())if(explored(p,h.x,h.y))paintHex(h.q,h.r,previewPalette[h.ok?'okHover':'badHover']);
   }
   const routeEnd=info.end??target,routeStart=info.start??plan.start;
   const [rq,rr]=terrainHex(routeEnd.x,routeEnd.y);
   if(explored(p,x,y))paintHex(rq,rr,palette,true);
   if(plan.start&&info.route?.length&&info.route.every(t=>explored(p,t.x,t.y))){
    const d=Math.hypot(routeEnd.x-routeStart.x,routeEnd.y-routeStart.y),n=Math.max(1,Math.ceil(d*3));
    ctx.strokeStyle=info.ok?'#c2f6bb':'#ff98a0';ctx.lineWidth=2.1;ctx.beginPath();
    for(let i=0;i<=n;i++){
     const f=i/n,q=xy(routeStart.x+(routeEnd.x-routeStart.x)*f,routeStart.y+(routeEnd.y-routeStart.y)*f,.18);
     if(i)ctx.lineTo(q.x,q.y);else ctx.moveTo(q.x,q.y);
    }
    ctx.stroke();
   }
   if(explored(p,x,y))marker(routeEnd,.72);
  }
  drawHeightLabels(area);
 }
 // A single cursor hex, not a per-frame scan of the terrain or cadastral map.
 // Use the same footprint helper and land ownership as the placement check.
 if(pt&&explored(p,pt.x,pt.y)&&(plan.heightOnly||Object.hasOwn(BUILD,plan.type)||
   ['road','workedRoad','wall','fortification','teardown'].includes(plan.type))){
  const land=realmPropertyHex(s,p,pt.x,pt.y);
  if(land){
   const color=land.kind==='mine'?'#a3ebc5':land.kind==='private'?'#f4a0a4':land.kind==='crown'?'#f2cf87':'#dfdfd1';
   const at=xy(land.x,land.y,.17);
   if(!at.behind){
    ctx.lineWidth=1.2;paintHex(land.q,land.r,['transparent',color],true);
    ctx.font='600 11px sans-serif';ctx.textAlign='center';ctx.textBaseline='middle';
    const width=ctx.measureText(land.label).width+14,x=Math.max(width*.5,Math.min(cam.w-width*.5,at.x)),y=Math.max(12,at.y-18);
    ctx.fillStyle='#191310e8';ctx.fillRect(x-width*.5,y-8,width,16);
    ctx.fillStyle=color;ctx.fillText(land.label,x,y);
   }
  }
 }
 ctx.restore();
}

function drawTeardownMarkers(){
 if(!s.teardowns||cam.scale<7&&!cam.fp)return;
 const jobs=Object.values(s.teardowns);
 if(!jobs.length)return;
 const p=me();
 ctx.save();
 for(const q of jobs){
  if(!teardownVisible(p,q)||distance(q,cam)>cam.w/Math.max(6,cam.scale)+8)continue;
  const b=q.kind==='building'?s.buildings[q.building??q.target]:null;
  if(q.kind==='building'&&!b)continue;
  const rise=b?(b.type==='tent'?1.56:b.type==='well'?1.36:2*(houseSpec(s,b)?.stories??(b.type==='tower'?2:1))+.70):.14;
  const point=b&&drawingRelief?reliefProject(cam,q.x,q.y,reliefHeight(s,q.x,q.y)+rise):mapPoint(q.x,q.y,rise);
  if(point.behind||point.x<0||point.x>cam.w||point.y<0||point.y>cam.h)continue;
  const y=point.y-(drawingRelief?9:7);
  ctx.fillStyle='#21180ee8';ctx.fillRect(point.x-29,y-11,58,13);
  ctx.fillStyle='#ffd58b';ctx.font='700 9px sans-serif';ctx.textAlign='center';ctx.textBaseline='middle';
  ctx.fillText('WORK '+teardownPercent(q)+'%',point.x,y-4);
 }
 ctx.restore();
}
function nearbyResidentReport(){
 const p=me();
 return s.director?.reports?.findLast(r=>{
    if(seenLetters.has(r.id)||r.privateTo!=null&&r.privateTo!==role)return false;
    const n=s.people[r.person];
    if(!n||n.hp<=0||n.bed||distance(n,p)>2.05||(n.inside??null)!==(p.inside??null)||!matchingHouseFloor(n,p))return false;
    if(r.kind==='message')return !p.inside&&s.director.messengers?.[r.mission]?.phase==='waiting';
    if(s.settlementAudiences)return false;
    if(r.privateTo!==role||s.time-r.t>120)return false;
    return r.kind==='counsel'&&!!n.advisor||r.kind==='favor'&&n.royalFavor?.offered&&n.royalFavor.role===role&&n.royalFavor.expiry>s.time;
   });
}
function royalAudiencePanel(){
 const p=me(),town=s.buildings[p.inside]?.flag??territoryAt(s,p.x,p.y),slot=s.buildings[town]?.royalAudience;
 if(lastClosedAudience&&lastClosedAudience!==slot?.id)lastClosedAudience=null;
 const n=s.people[slot?.person],pane=dialogContext,modal=$('dialog').open;
 if(modal&&pane?.audience&&(!slot||slot.id!==pane.audience)){
  // A council briefing replaces an interrupted petition rather than keeping
  // two panels (and two simultaneous expectations) open.
  if(slot?.kind!=='counsel'){$('dialog').close();return;}
 }
 if(!n||slot.role!==role||n.hp<=0||slot.id===lastClosedAudience||distance(n,p)>2.18||(n.inside??null)!==(p.inside??null)||!matchingHouseFloor(n,p))return;
 if(pane?.audience===slot.id)return;
 if(modal&&pane?.which==='resident'&&pane.context===slot.person){pane.audience=slot.id;pane.audienceClosed=false;body();return;}
 if(modal&&(slot.kind!=='counsel'||pane?.which!=='resident'||s.people[pane.context]?.advisor))return;
 // The authority retains the slot until Close; reopening the browser can
 // therefore recover the request even if its ledger entry was rotated out.
 if(modal&&pane?.which==='resident'){
  endTalk();dialogContext={which:'resident',context:slot.person,audience:slot.id};
  body();
 }else open('resident',slot.person,false,{which:'resident',context:slot.person,audience:slot.id});
}
let heardRefreshAt=0,wasRescue=false,rescuePanelMark='',rescuePanelAt=0;
let lastSpiritDeathNotice=null;
let nextFixturePanelCheck=0,nextServicePanelCheck=0,presentedFrames=0;
let lastLivestockResult=null,perspectiveRefreshAt=0;
perspectiveHUD=createPerspectiveHUD({getView:perspectiveView,send:async a=>{const ok=await action(a);perspectiveCacheAt=-Infinity;return ok;},lock:toggleLookLock,viewMode:()=>mode&&!commandCamera&&!$('dialog').open?appliedPerspective:null});
function frame(t){
 refreshMobileBowAttack();
 if(rangedReleasePending?.queued&&me()?.archeryDraw?.token!==rangedReleasePending.token)rangedReleasePending=null;
 if(rangedMouseHold){const p=rangedMouseHero(),h=rangedMouseHold;
  if(!p||p.id!==h.id||p.life!==h.life||p.weapon!==h.weapon||(p.gearEquipped?.weapon??null)!==h.gear){cancelRangedMouse();drag=null;}
  else rangedMouseUpdate(t);
 }
 updateRealmAmbience(t);
 if(commandCamera&&(!mode||commandCamera.scope!==thoughtSession||!commandTransition&&(me().hp<=0||me().rescue||rtsView()?.active===false)))restoreRtsCamera();
 const result=mode&&me().livestockCareResult;
 if(result){
  const mark=[thoughtSession,mode,key,me().id,me().life,result.id,result.serial,result.until,result.at].join('/');
  if(lastLivestockResult!==mark){
   lastLivestockResult=mark;
   if(s.time-result.at<1.2&&result.message)hint(result.message);
  }
 }
 if(mode&&t>=rtsNextHeartbeat){
  if(commandCamera&&!commandTransition){rtsNextHeartbeat=t+9000;void action({action:"rtsCommand",op:"heartbeat"},true);}
  else if(!commandCamera&&!commandTransition&&rtsRecoveredSession!==thoughtSession&&rtsView()?.active){
   rtsRecoveredSession=thoughtSession;rtsNextHeartbeat=t+1000;
   void action({action:"rtsCommand",op:"exit"},true);
  }
 }
 // Reserve the next callback first. A transient display/context failure
 // must not permanently stop simulation, touch input or the HUD.
 requestAnimationFrame(frame);
 if(spectator){
  try{drawSpectatorFrame(t);}
  catch(err){console.error('Spectator realm paused.',err);exitSpectator('Spectator could not continue. Your solo save was not changed.');}
  return;
 }
 let stepCost=0;
 playerStallPanel.update(t);
 pulseEarth(t);
 pulseHeldGather(t);
 if(dialogContext?.which==='furniture'&&t>=nextFixturePanelCheck&&$('body').querySelector('[data-fixture-pending="true"]')){
  nextFixturePanelCheck=t+350;
  const q=dialogContext.context,info=furnitureUseOptions(s,me(),q?.inside?s.buildings[q.inside]:null,q?.id);
  if(info?.batch&&(typeof info.batch.ready==='number'?info.batch.ready<=s.time:info.batch.ready))body();
 }
 if(dialogContext?.which==='resident'&&dialogContext.page==='quests'&&t>=nextServicePanelCheck){
  nextServicePanelCheck=t+450;
  if([...$('body').querySelectorAll('[data-ready-service]')].some(v=>Number(v.dataset.readyService)<=s.time))body();
 }
 if(dialogContext?.which==='talk'&&t>=heardRefreshAt){heardRefreshAt=t+1000;renderHeardNearby(t);}
 const real=Math.max(0,t-prev),dt=Math.min(.05,real*.001);prev=t;updatePlacementTurn(Math.min(.16,real*.001));
 if(talkSession&&$('dialog').open&&!document.hidden&&t>=talkPingAfter){
  talkPingAfter=t+12000;void action({action:'keepSpeak',id:talkSession},true);
 }
 // Measure actual completed world draws, not merely animation callbacks.
 if(mode==='solo'&&!document.hidden&&(me().hp>0||me().rescue)){
  // Aim is input to the contact step, not only a renderer update afterwards.
  const hero=me();
  if(!hero.rescue&&!commandCamera&&!commandTransition){setRealmFacing(hero,aimHero(interpolated.get(hero.id)??hero));
   if(!movingInput())predictRealmGoal(s,hero,dt);}
  spill=Math.min(.6,spill+Math.min(.25,real*.001));
  if(spill>=.075){
   const started=performance.now(),slice=Math.min(.13,spill);
   advanceRestingRealm(s,slice,[2],true);spill-=slice;
   soloResidents.sample(s,cam,hero,t);
   const cost=performance.now()-started;stepCost=cost;simMs+=.1*(cost-simMs);maxSimMs=Math.max(cost,maxSimMs*.992);
  }
  queueSoloSave(t);
 }
 const selfRescue=!!mode&&!!me().rescue;
 if(selfRescue&&!wasRescue){
  if($('dialog').open)$('dialog').close();
  interactiveMenu(false);stopMotion();placing=null;selected=null;pan=false;
  if(me().deathIncident)hint('Downed: '+realmDeathReason(me().deathIncident)+'.');
 }
 if(mode&&selfRescue!==wasRescue&&dialogContext?.which==='fallen'&&selfRescue)$('dialog').close();
 wasRescue=selfRescue;
 const spiritDeath=mode&&realmIsSoul(me())?me().lastRecordedDeath:null;
 if(spiritDeath){
  const key=[s.seed,spiritDeath.life,spiritDeath.at,spiritDeath.cause].join('/');
  if(key!==lastSpiritDeathNotice){
   lastSpiritDeathNotice=key;hint('You died: '+realmDeathReason(spiritDeath)+'.');
  }
 }else lastSpiritDeathNotice=null;
 if(mode&&dialogContext?.which==='rescue'&&t>=rescuePanelAt){
  rescuePanelAt=t+120;
  const target=s.players[dialogContext.context],care=target?.rescue;
  const mark=JSON.stringify([dialogContext.context,care?.state,care?.food,care?.water,care&&realmRescueOptions(s,me(),target)]);
  if(mark!==rescuePanelMark){rescuePanelMark=mark;body();}
  const count=$('body').querySelector('[data-rescue-timer]');
  if(count)count.textContent=rescueClockText(care?.remaining);
 }
 if(mode&&me().hp<=0&&!me().rescue&&dialogContext?.which!=='fallen'){
  if(mode==='solo')put(KEY,s);
  pageTrail.length=0;open('fallen',null,true);
 }
 pulseHeldAttack(t);
 pollRealmGamepad(t);
 sample(t);
 if(!document.hidden)trackTutorialTravel(t);
 applyPerspective();
 if(t>=perspectiveRefreshAt){perspectiveRefreshAt=t+120;perspectiveHUD?.refresh();}
 const renderWorldView=activeWorldView();
 const drawRelief=renderWorldView==='relief'&&(cam.fp||cam.commandTopDown||cam.scale>=11);
 const gap=t-renderAt;
 // Let the browser pace actual 3D presentation. The old 72 FPS elapsed
 // gate discarded every other refresh on 75/90 Hz, even if work was ready.
 // The existing classic-map pacing, simulation and screenshot path remain.
 if(drawRelief||gap>=1000/72-.4||screenshots.pending()){
  if(document.hidden)return;
  const frameStart=performance.now();
  const renderDt=Math.min(.06,Math.max(0,(t-renderAt)/1000));renderAt=t;
  screenSettings.resize(cam,{fullQuality:screenshots.pending()});
  cam.scale=zoomScale();
  const p=me(),seen=new Set();
  cam.mist=mode?distanceFog(fogPreference,localPose&&mode==='live'?localPose.x:p.x,localPose&&mode==='live'?localPose.y:p.y,cam.scale,!!cam.fp,realmOption(s,'fogRadius')):null;
  const fight=mode==='live'&&(combatPresentation.busy()||combatIsHot(s,role));
  const delay=realmPeerDelay(averageArrival,SELF,fight);
  const renderTime=mode==='live'?worldPlayback.read(t,s.time,delay):s.time;
  const walkPose=mode==='solo'?soloResidents.read(t):null;
  let prevSample=history[0],nextSample=history.at(-1);
  for(let i=1;i<history.length;i++)if(history[i].time>=renderTime){prevSample=history[i-1];nextSample=history[i];break;}
  const w=prevSample&&nextSample&&nextSample!==prevSample?
   Math.max(0,Math.min(1,(renderTime-prevSample.time)/(nextSample.time-prevSample.time))):1;
  let liveLocal=localPose??p;
  if(mode==='live'&&clickPrediction&&!movingInput()){
   if(clickPrediction.confirmed&&!p.goal){
    correction=realmTravelOffset(clickPrediction,null,p);
    localPose={...p};liveLocal=localPose;clickPrediction=null;
   }else{
    predictRealmGoal(s,clickPrediction,renderDt);
    const dist=distance(p,clickPrediction);
    if(clickPrediction.confirmed&&dist>1.4){
     const fraction=Math.min(1,(dist-1.4)*renderDt*1.25/dist);
     clickPrediction.x+=(p.x-clickPrediction.x)*fraction;clickPrediction.y+=(p.y-clickPrediction.y)*fraction;
    }
    liveLocal=clickPrediction;
   }
  }
  if(mode==='live'&&!clickPrediction&&correction&&localPose){
   const step=Math.hypot(strideX,strideY);
   const stride=movingInput()?(step>1e-6?{x:strideX/step,y:strideY/step,distance:step}:
    lastVisualStride&&t-lastVisualStride.at<180?lastVisualStride:null):null;
   correction=realmTravelFrame(correction,renderDt,stride);
   if(correction)liveLocal={...localPose,x:localPose.x+correction.x,y:localPose.y+correction.y};
  }
  strideX=strideY=0;
  for(const o of [...Object.values(s.players),...Object.values(s.foes),...Object.values(s.people),...Object.values(s.elementalGolems??{}),...livestockAnimals(s)]){
   if(o.id!==p.id&&!fogShown(cam.mist,o.x,o.y,4))continue;
   seen.add(o.id);
   const prev=interpolated.get(o.id);
   const resident=!!walkPose&&(s.people[o.id]===o||!!o.animal&&s.husbandry?.animals?.[o.id]===o);
   const target=mode==='live'&&o.id===p.id?liveLocal:mode==='live'?realmActorAtPair(o.id,prevSample,nextSample,history,w,o):resident?walkPose(o):o;
   const seatedPose=o.id===p.id&&mode==='live'?liveLocal.seatPose??null:o.seatPose??null;
   if(!prev||prev.clearanceMove!==o.clearanceMove)interpolated.set(o.id,{x:target.x,y:target.y,clearanceMove:o.clearanceMove,houseHeight:target.houseHeight??0,excavationZ:target.excavationZ,inside:target.inside??null,gait:0,seatPose:seatedPose,aimX:o.aimX,aimY:o.aimY,face:o.face});
   else{
    const blend=o.id===p.id||resident?1:1-Math.exp(-renderDt*(mode==='solo'?22:o.role?(SELF?39:29):16));
    const x=(target.x-prev.x)*blend,y=(target.y-prev.y)*blend;
    prev.x+=x;prev.y+=y;prev.houseHeight=target.houseHeight??0;prev.excavationZ=target.excavationZ;prev.houseRamp=target.houseRamp;prev.inside=target.inside??null;prev.seatPose=seatedPose;
    if(o.id===p.id){prev.bodyCartX=target.bodyCartX;prev.bodyCartY=target.bodyCartY;}
    if(o.id===p.id){prev.face=(mode==='live'?liveLocal.face:o.face)??o.face;prev.aimX=(mode==='live'?liveLocal.aimX:o.aimX)??o.aimX;prev.aimY=(mode==='live'?liveLocal.aimY:o.aimY)??o.aimY;prev.marchX=(mode==='live'?liveLocal.marchX:o.marchX)??o.marchX;prev.marchY=(mode==='live'?liveLocal.marchY:o.marchY)??o.marchY;if(movingInput()){walkFrames++;const size=Math.hypot(x,y);if(size>.0005)walkMoved++;walkPeak=Math.max(walkPeak,size);}}
    else if(seatedPose||o.role&&o.mouseFacing||o.combatCue?.end>renderTime||o.marchFacing||o.movingFacingUntil>renderTime){
     prev.aimX=o.aimX??prev.aimX;prev.aimY=o.aimY??prev.aimY;prev.face=o.face??prev.face;
    }else{
     const length=Math.hypot(x,y);
     if(length>.0025){prev.aimX=x/length;prev.aimY=y/length;if(Math.abs(x)>.002)prev.face=Math.sign(x);}
     else if(!Number.isFinite(prev.aimX)||!Number.isFinite(prev.aimY)){prev.aimX=o.aimX;prev.aimY=o.aimY;prev.face=o.face;}
    }
    sampleRealmGait(prev,x,y,renderDt);
   }
  }
  for(const id of interpolated.keys())if(!seen.has(id))interpolated.delete(id);
  const v=interpolated.get(p.id)??p;
  canvas.dataset.distanceFog=cam.mist?.mode??'off';
  canvas.dataset.nearbyActors=String(seen.size);
  if(mode==='live'){
   v.presentation=combatPresentation.frame(t,p.combatCue,renderTime);
   v.guardHeld=guardKey&&p.hp>0&&p.stamina>0;
  }
  if(cam.fp){if(cam.fp.third)withBuildingQueries(s,()=>perspectiveBoom({...p,...v}));else{cam.x=v.x;cam.y=v.y;cam.h3=realmVisualHeight(s,{...p,...v},.80);}}
  else if(!pan){const ease=1-Math.exp(-renderDt*18);cam.x+=(v.x-cam.x)*ease;cam.y+=(v.y-cam.y)*ease;}
  const combatClock=mode==='live'?renderTime:s.time;
  const visualTime=t/1000*REALM_PLAY_RATE;
  const sightEnabled=!!mode&&!spectator&&s.realmSight===1&&p.hp>0&&!realmIsSoul(p);
  if(sightIndicator.hidden===sightEnabled)sightIndicator.hidden=!sightEnabled;
  if(sightEnabled){
   const status=sampleSightStatus(canvas,s,p,t/1000,realmSightStatus);
   if(sightIndicator.dataset.status!==status){
    canvas.dataset.sightStatus=sightIndicator.dataset.status=status;
    const label='Visibility: '+sightLabel(status);
    sightText.textContent=sightIndicator.title=label;
    sightInk.clearRect(0,0,sightArt.width,sightArt.height);
    drawSightEye(sightInk,24,24,status,31);
   }
  }else if(sightIndicator.dataset.status){
   delete canvas.dataset.sightStatus;
   delete sightIndicator.dataset.status;
  }
  const facing=Math.atan2(v.aimY??0,v.aimX??1),deaf=realmActorDeaf(s,p);
  if(deaf)deafAudioCutoff=s.time;
  for(const o of impacts.read(s.fx,s.impactSerial,combatClock,{...p,...v},(x,y)=>explored(p,x,y))){
   if(!document.hidden&&!deaf)impactAudio.play(o.kind,Math.max(0,1-o.distance/(o.radius??14))**1.35,(o.x*Math.sin(facing)-o.y*Math.cos(facing))/7);
   if(cam.fp&&(o.kind==='hit'||o.kind==='wood'||o.kind==='block'||o.kind==='magic')&&o.distance<3.1&&
      (o.distance<.45||o.x*Math.cos(facing)+o.y*Math.sin(facing)>o.distance*.62)){
    contactUntil=t+128;contactTone=o.kind==='magic'?'#ffd98e':o.kind==='block'?'#cdf5ff':'#f3ddbb';
   }
  }
  if(!document.hidden&&!deaf&&s.husbandry?.version===1&&t>=animalAudioAt){
   const choices=livestockAnimals(s).filter(n=>(n.inside??null)===(p.inside??null)&&explored(p,n.x,n.y)&&Math.hypot(n.x-v.x,n.y-v.y)<9);
   const animal=choices.find(n=>n.activity==='Fleeing'||n.activity==='Alert')??choices[animalAudioSerial++%Math.max(1,choices.length)];
   animalAudioAt=t+3500+(animalAudioSerial*1793%4300);
   if(animal){
    const dx=animal.x-v.x,dy=animal.y-v.y,dist=Math.hypot(dx,dy);
    const danger=animal.activity==='Fleeing'||animal.activity==='Alert';
    impactAudio.play(danger?'animalAlarm':'animal'+animal.animal[0].toUpperCase()+animal.animal.slice(1),
     (1-dist/9)*(danger?.57:.32),(dx*Math.sin(facing)-dy*Math.cos(facing))/7);
   }
  }
  // The input above samples the view already on screen. Switch every
  // inverse transform together before drawing the next projection, so
  // a held key starts its next sample in screen axes of that new view.
  if(cam.fp&&renderWorldView==='flat')changePerspective(false);
  const wantRelief=renderWorldView==='relief'&&(!!cam.fp||!!cam.commandTopDown||cam.scale>=11)&&landscape3d.available();
  drawingRelief=wantRelief;
  if(drawingRelief&&!cam.fp&&!cam.commandTopDown)cam.h3=reliefCenter(s,cam,v);
  let castingSample=p.elementalChannel?elementalCursorAim():null;
  const applyAim=()=>{
   const aim=rangedMouseHold?archeryAimSample(v).aim:aimHero(v);
   if(!aim||p.hp<=0)return;
   if(p.elementalChannel){
    const current=castingSample?.castAim,dx=current?.dir?.[0]??current?.x-v.x,dy=current?.dir?.[1]??current?.y-v.y;
    const len=Math.hypot(dx,dy);
    if(len>.025){v.aimX=dx/len;v.aimY=dy/len;if(Math.abs(v.aimX)>.02)v.face=Math.sign(v.aimX);}
    return;
   }
   if(realmActionChannel(p))return;
   if(mode==='solo')setRealmFacing(p,aim);
   else if(localPose)setRealmFacing(localPose,aim);
   // Match the held attack direction to the presented swing, even while
   // hosted combat is a few frames behind authoritative simulation time.
   const shown=touchOwnsFacing&&mode==='live'?touchFacingBearing(touchHeading,touchStrike?.aim,
    v.presentation?v.presentation.cue:p.combatCue,v.presentation?.time??renderTime,aim):aim;
   v.aimX=shown[0];v.aimY=shown[1];if(Math.abs(shown[0])>.02)v.face=Math.sign(shown[0]);
  };
  applyAim();
  const footsteps=footSplashes.frame(s,s.players,interpolated,t/1000,mode&&(cam.scale>=8||cam.fp)?v:null,
   (a,q)=>a.id===p.id?(movingInput()||!!p.goal||!!clickPrediction):fogShown(cam.mist,q.x,q.y,2)&&explored(p,q.x,q.y));
  const cleanFrame=screenshots.pending(),worldSelection=cleanFrame?null:targetNow(),pulse=cleanFrame?null:objectContacts.sample(t,contactRealm());
  cam.captainIds=cleanFrame?null:visibleCaptainRanks();
  const constructionMarks=constructionPlacementFrame(p,cleanFrame,t);
  if(drawingRelief&&!landscape3d.draw(ctx,s,p,cam,worldSelection,interpolated,visualTime,combatClock,cleanFrame,footsteps,pulse,constructionMarks)){
   if(cam.fp)changePerspective(false);drawingRelief=false;castingSample=p.elementalChannel?elementalCursorAim():null;applyAim(); // A lost graphics context falls back to flat controls too.
  }
  if(!drawingRelief){landscape3d.hide();drawRealm(canvas,ctx,s,p,cam,worldSelection,interpolated,visualTime,combatClock,cleanFrame,footsteps,pulse,constructionMarks);}
  else if(mode&&!cam.fp&&!cam.commandTopDown&&!cam.handheld&&cam.scale<14.2&&frameMs<13&&t>=classicPrimeAt){
   classicPrimeAt=t+140;primeClassicMap(canvas,s,p,cam);
  }
  if(!cleanFrame){drawConstructionRoadMarks(constructionMarks);rtsHud.render(ctx,cam,t,renderDt);paintGuardOrders();if(commandCamera)rtsOverview.draw(t);}
  paintInspection(t,{...p,...v},cleanFrame);
  if(cleanFrame)screenshots.capture();
  else if(mode){paintHeardFootsteps(t/1000,v);drawTeardownMarkers();paintPartyPings(t);paintNomadOrder(t,p);}
  drawPlayerSpeech(t);
  if(mode&&!spectator)paintElementalAim(p,v,t,cleanFrame,castingSample);
  paintArcheryReticle(p,v,cleanFrame);
  const displayView=cam.fp?(cam.fp.third?'third-person':'first-person'):drawingRelief?(cam.commandTopDown?'top-down':'3d'):'2d';if(canvas.dataset.renderer!==displayView)canvas.dataset.renderer=displayView;
  if(cam.fp&&placing)cursor=screen({});
  if(placing&&placing.type!=='partyPing')drawPlacement(placing,cam.fp?screen({}):pointer?screen({clientX:pointer.x,clientY:pointer.y}):cursor);
  else if(mode&&p.hp>0&&terrainHeightsOn&&!cleanFrame)drawPlacement(terrainHeightPlan,null);
  if(cam.fp&&!cam.fp.third&&document.pointerLockElement===canvas){
   ctx.fillStyle='#ffe8ba';ctx.fillRect(cam.w*.5-1,cam.h*.5-1,3,3);
   if(contactUntil>t){
    const x=cam.w*.5,y=cam.h*.5,r=9+(128-(contactUntil-t))*.027;
    ctx.globalAlpha=(contactUntil-t)/128;ctx.strokeStyle=contactTone;ctx.lineWidth=1.6;
    ctx.beginPath();for(const i of [-1,1])for(const j of [-1,1]){ctx.moveTo(x+i*r,y+j*r);ctx.lineTo(x+i*(r-4),y+j*(r-4));}
    ctx.stroke();ctx.globalAlpha=1;
   }
  }
  if(Number.isFinite(gap)&&gap>1)fps+=.045*(1000/gap-fps);
  canvas.dataset.presentedFrames=String(++presentedFrames);
  frameMs+=.08*((performance.now()-frameStart)-frameMs);
  maxFrameMs=Math.max(frameMs,maxFrameMs*.997,performance.now()-frameStart);
 }
 if(t-lastHud>230){
  if(mode)closeDistantWorldSheets();
  if(mode==='solo'&&s.localDialogue)receiveNearbySpeech(localSpeechView(t,me()),t);
  if(mode&&s.warPlanning===1)commands();
  if(mode&&!placing&&s.settlementAudiences)royalAudiencePanel();
  if(mode&&!placing&&!$('dialog').open){
   const r=nearbyResidentReport();
   if(r){seenLetters.add(r.id);open('resident',r.person);}
  }
  hud();lastHud=t;updatePerformanceReadout();rtsHud.update();syncRtsVoice();
  if(dialogContext&&dialogContext.which!=='talk'&&!(dialogContext.which==='warAdvisor'&&isRtsRules())&&!$('body').contains(document.activeElement))body(true);
  if(t>noticeUntil&&$('notice').textContent)$('notice').textContent='';
  if(dialogContext?.which==='lockedDoor'){
   const lock=s.buildings[dialogContext.context]?.door,call=lock?.knock;
   const mark=JSON.stringify([lock?.locked,lock?.hp,call?.resident,call?.ready,call?.expires]);
   if(mark!==dialogContext.knockMark||call?.ready&&call.expires<=s.time&&$('body').querySelector('[data-act=converse]'))body();
  }
  if(dialogContext?.which==='building'&&s.buildings[dialogContext.context]?.type==='market'&&document.activeElement?.tagName!=='INPUT'){
   const status=s.markets[dialogContext.context]?.phase;
   if(['loading','outbound','returning','cancelling'].includes(status)||(!scripted()&&! $('tradeform')&&status))body(true);
  }
 }
}
screenSettings.resize(cam);requestAnimationFrame(frame);

$('body').addEventListener('change',e=>{if(e.target.id==='gameplayCharacter'&&dialogContext?.which==='gameplayTools')void useGameplay('view',null,Number(e.target.value));});
