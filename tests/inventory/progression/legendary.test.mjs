import assert from 'node:assert/strict'
import test from 'node:test'
import { InventoryService } from '../../../src/app/services/inventory/InventoryService.ts'
import { StatusService } from '../../../src/app/services/character/StatusService.ts'
import { PerksService } from '../../../src/app/services/character/PerksService.ts'
import { DayTimeService } from '../../../src/app/services/world/DayTimeService.ts'
import { buildVendorSeeds, vendorItemPool } from '../../../src/app/content/inventory/vendorSeeds.ts'
import { resolveSkillEffects } from '../../../src/domain/skills/effects.ts'
import { content } from '../../helpers/content.mjs'
const data=content(),id='merchant:worker-basic',stack=(itemId,quantity=1)=>({itemId,quantity})
const quantity=(inventory,itemId)=>inventory.getSnapshot().containers[id].items.filter(i=>i.itemId===itemId).reduce((sum,i)=>sum+i.quantity,0)

test('ordinary vendors never generate pistol ammunition, including morning refreshes',()=>{
 const seeds=buildVendorSeeds(data.dialogues,data.items)
 assert.ok(seeds.every(seed=>!seed.items?.some(item=>item.itemId==='pistol-ammunition')&&!seed.loot?.itemIds.includes('pistol-ammunition')))
 assert.ok(!vendorItemPool({categories:[...new Set(data.items.map(item=>item.category))]},data.items).includes('pistol-ammunition'))
 const inventory=new InventoryService(data.items,seeds,()=>0)
 for(const phase of ['morning','night','morning']){
  inventory.refreshContainers(phase)
  assert.ok(Object.values(inventory.getSnapshot().containers).every(container=>!container.items.some(item=>item.itemId==='pistol-ammunition')))
 }
})

test('legacy vendor bullets retire while player deposits survive migration and skill toggles', () => {
 let skill=14
 const make=()=>new InventoryService(data.items,buildVendorSeeds(data.dialogues,data.items),()=>0,[],undefined,undefined,undefined,undefined,()=>20,false,undefined,undefined,()=>({barter:skill}))
 const old=make().saveState()
 delete old.barterAmmoVersion
 old.containers[id].items.push(stack('pistol-ammunition',5))
 old.deposits[id]=[stack('pistol-ammunition',1)]
 old.legendaryBarterStock={visible:true,items:[]}
 const inventory=make();inventory.restoreState(old);inventory.syncLegendaryStock()
 assert.equal(quantity(inventory,'pistol-ammunition'),1)
 skill=15;inventory.syncLegendaryStock();assert.equal(quantity(inventory,'pistol-ammunition'),1)
 const saved=inventory.saveState(),restored=make()
 restored.restoreState(saved);restored.syncLegendaryStock()
 assert.equal(quantity(restored,'pistol-ammunition'),1)
 assert.equal(restored.saveState().legendaryBarterStock.visible,false)
})

test('legendary Barter changes prices without creating stock or rerolling visits', () => {
 let skill=14,rolls=0
 const inventory=new InventoryService(data.items,buildVendorSeeds(data.dialogues,data.items),()=>{rolls++;return 0},[],undefined,undefined,undefined,undefined,()=>20,false,undefined,undefined,()=>({barter:skill}))
 inventory.openContainer(id)
 const stock=inventory.getSnapshot().containers[id].items, count=rolls
 for (skill of [15,14,20,0]) {
  inventory.syncLegendaryStock()
  assert.deepEqual(inventory.getSnapshot().containers[id].items,stock)
  assert.equal(inventory.saveState().legendaryBarterStock,undefined)
 }
 assert.equal(rolls,count)
 assert.equal(quantity(inventory,'pistol-ammunition'),0)
})

test('deposited bullets survive skill loss and ordinary refresh without free replenishment', () => {
 let skill=15
 const inventory=new InventoryService(data.items,buildVendorSeeds(data.dialogues,data.items),()=>0,[stack('pistol-ammunition')],undefined,undefined,undefined,undefined,()=>20,false,undefined,undefined,()=>({barter:skill}))
 inventory.openContainer(id);inventory.storeItem('pistol-ammunition',0)
 assert.equal(quantity(inventory,'pistol-ammunition'),1)
 for (skill of [14,15]) {
  inventory.syncLegendaryStock();assert.equal(quantity(inventory,'pistol-ammunition'),1)
 }
 inventory.refreshContainers('morning')
 assert.equal(quantity(inventory,'pistol-ammunition'),1)
})

test('legacy stat stock is removed once while matching player deposits remain', () => {
 const make=()=>new InventoryService(data.items,buildVendorSeeds(data.dialogues,data.items),()=>0)
 const inventory=make(),saved=inventory.saveState()
 const ordinary=saved.containers[id].items.filter(item => item.itemId !== 'work-jacket')
 saved.containers[id].items=[...ordinary,stack('work-jacket',2)]
 saved.deposits[id]=[stack('work-jacket')]
 saved.legendaryBarterStock={visible:true,items:[stack('work-jacket')]}
 inventory.restoreState(saved);inventory.syncLegendaryStock()
 assert.equal(quantity(inventory,'work-jacket'),1)
 const retired=inventory.saveState()
 inventory.syncLegendaryStock();assert.deepEqual(inventory.saveState(),retired)
 const restored=make();restored.restoreState(retired);restored.syncLegendaryStock()
 assert.equal(quantity(restored,'work-jacket'),1)
})

test('morning clears retired perk stock metadata while ordinary stock and deposits refresh normally', () => {
 let roll=0
 const inventory=new InventoryService(data.items,buildVendorSeeds(data.dialogues,data.items),()=>roll)
 const saved=inventory.saveState()
 saved.legendaryBarterStock={visible:false,items:[stack('pistol-ammunition',6)]}
 inventory.restoreState(saved)
 inventory.openContainer(id);inventory.grantItems([stack('work-jacket')]);inventory.storeItem('work-jacket',0)
 inventory.refreshContainers('night')
 assert.ok(inventory.saveState().legendaryBarterStock)
 roll=0.999;inventory.refreshContainers('morning')
 assert.equal(inventory.saveState().legendaryBarterStock,undefined)
 assert.equal(quantity(inventory,'lockpick'),3)
 assert.equal(quantity(inventory,'pistol-ammunition'),0)
 assert.equal(quantity(inventory,'work-jacket'),1)
})

test('one fallback bullet merges with a partial stack and blocked output preserves all scrap', () => {
 const rolls=[0.9,0.99]
 const inventory=new InventoryService(data.items,[],()=>rolls.shift()??0,[stack('bent-nails'),stack('pistol-ammunition',5),...['rope','wrench','pliers','cloth'].map(itemId=>stack(itemId))],undefined,undefined,undefined,undefined,()=>20,false,undefined,()=>15)
 inventory.openInventory();inventory.useItem(0)
 assert.deepEqual(inventory.getSnapshot().items.filter(item=>item.itemId==='pistol-ammunition'),[stack('pistol-ammunition',6)])
 const custom=data.items.map(item=>item.id==='bent-nails'?{...item,maxStack:2}:item)
 const blocked=new InventoryService(custom,[],()=>0.9,[stack('bent-nails',2),...['rope','wrench','pliers','cloth','letter'].map(itemId=>stack(itemId))],undefined,undefined,undefined,undefined,()=>20,false,undefined,()=>15)
 blocked.openInventory();const before=blocked.getSnapshot();blocked.useItem(0)
 assert.equal(blocked.getSnapshot(),before)
})

test('legendary scrap failures award bullets repeatedly while successful item recovery awards no bullets', () => {
 const rolls = [0.9, 0, 0.9, 0.4, 0, 0, 0]
 const messages = []
 let skill = 15
 const inventory = new InventoryService(data.items, [], () => rolls.shift() ?? 0,
  [stack('bent-nails'), stack('bent-nails'), stack('bent-nails'), stack('bent-nails')],
  undefined, undefined, undefined, message => messages.push(message), () => 20, false, undefined, () => skill)
 inventory.openInventory()
 const scrap = () => inventory.useItem(inventory.getSnapshot().items.findIndex(item => item.itemId === 'bent-nails'))
 scrap(); scrap()
 assert.equal(inventory.getSnapshot().items.find(item => item.itemId === 'pistol-ammunition').quantity, 2)
 assert.match(messages.at(-1), /1 pistol ammunition/)
 scrap()
 assert.equal(inventory.getSnapshot().items.find(item => item.itemId === 'pistol-ammunition').quantity, 2)
 assert.ok(inventory.getSnapshot().items.some(item => item.itemId === 'screwdriver'))
 skill = 14
 rolls.push(0.99)
 scrap()
 assert.equal(inventory.getSnapshot().items.find(item => item.itemId === 'pistol-ammunition').quantity, 2)
 assert.match(messages.at(-1), /Nothing usable/)
})

test('Erudition item recovery and Medicine recovery each apply once and previews match actual healing',()=>{
 const time=new DayTimeService(),medicine=resolveSkillEffects({medicine:15},data.skills).recovery
 const status=new StatusService(undefined,()=>medicine),perks=new PerksService(data.ui.perks,time,status,undefined,undefined,data.ui.consumableBuffs,()=>1.5)
 status.setItemEffects(perks);status.restoreState({health:1,energy:100,sanity:100})
 const bandage=data.items.find(item=>item.id==='bandage'),expected=status.getRecovery(status.getItemRecovery(bandage.recovery,bandage.id)).health
 const inventory=new InventoryService(data.items,[],()=>0,[stack('bandage')],status,undefined,undefined,undefined,()=>20)
 inventory.useItem(0);status.updateRecovery(bandage.recoveryDurationMs);assert.equal(status.getSnapshot().health,Math.min(100,1+expected))
 assert.equal(inventory.getSnapshot().items.length,0)
})
