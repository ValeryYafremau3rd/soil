import test from 'node:test'
import assert from 'node:assert/strict'
import { DialogueService } from '../../../src/app/services/dialogue/DialogueService.ts'

test('NPC replies prefix quest titles, retain requirements and remove editorial brackets', () => {
  const dialogue = new DialogueService(undefined, {
    getQuestTitle: id => id === 'job' ? 'First Steps' : undefined,
    getTrust: () => 2, skill: () => 5,
    canChoose: () => true, choose: () => true, canOffer: () => true,
  })
  dialogue.openDialogue('Pavel', { start: 'root', nodes: {
    root: { text: 'Hello.', choices: [
      { id: 'topic', text: '[Quest] Discuss the job.', questTopic: 'job', next: 'job' },
      { id: 'offer', text: '[Work] Any work?', next: 'offer' },
      { id: 'news', text: '[Town situation] What happened?' },
      { id: 'trade', text: '[Barter] Trade.', barter: true },
    ] },
    offer: { text: 'A job.', choices: [
      { id: 'accept', text: '[Courier] Accept.', acceptQuestId: 'job' },
    ] },
    job: { text: 'Details.', choices: [
      { id: 'finish', text: '[Quest] [Medicine] Help.', questId: 'job',
        trustRequirement: 2, skillRequirement: { skill: 'medicine', level: 4 } },
      { id: 'back', text: 'Something else...', next: 'root' },
    ] },
  } }, 'clerk')
  const labels = () => Object.fromEntries(dialogue.getSnapshot().conversation.choices
    .map(choice => [choice.id, choice.text]))
  assert.equal(labels().topic, '[First Steps] Discuss the job.')
  assert.equal(labels().offer, '[First Steps] Any work?')
  assert.equal(labels().news, 'What happened?')
  assert.equal(labels().trade, '[Barter] Trade.')
  const emphasis = Object.fromEntries(dialogue.getSnapshot().conversation.choices
    .map(choice => [choice.id, choice.questRelated]))
  assert.equal(emphasis.topic, true)
  assert.equal(emphasis.offer, true)
  assert.equal(emphasis.news, false)
  assert.equal(emphasis.trade, false)
  dialogue.chooseReply('topic')
  assert.equal(labels().finish, '[First Steps] [Trust 2/2] [Medicine 5/4] Help.')
  assert.equal(labels().back, '[Back]')
  dialogue.chooseReply('back')
  dialogue.chooseReply('offer')
  assert.equal(labels().accept, '[First Steps] Accept.')
  assert.equal(labels().back, '[Back]')
})
