import {describe,it,expect} from 'vitest'
import {canTransition,mayRead,deadlineFor,attachmentAllowed,latestGate,submissionGate} from '../shared/workflow'
describe('Business rules',()=>{
 it('requires escalation reason and respects transition graph',()=>{expect(canTransition('in_progress','escalated','')).toBe(false);expect(canTransition('in_progress','escalated','SLA')).toBe(true);expect(canTransition('closed','open')).toBe(false)})
 it('isolates customer requests and assigned agents',()=>{const r={client_id:'client',assignee_id:'agent'};expect(mayRead({id:'other',role:'Client'},r)).toBe(false);expect(mayRead({id:'agent',role:'Agent'},r)).toBe(true);expect(mayRead({id:'other',role:'Agent'},r)).toBe(false)})
 it('calculates SLA in hours',()=>expect(deadlineFor(new Date('2026-01-01T00:00:00Z'),4)).toBe('2026-01-01T04:00:00.000Z'))
 it('validates attachment limits',()=>{expect(attachmentAllowed('image/png',15,2)).toBe(true);expect(attachmentAllowed('text/html',15,0)).toBe(false);expect(attachmentAllowed('image/png',3000000,0)).toBe(false);expect(attachmentAllowed('image/png',15,3)).toBe(false)})
 it('rejects stale search response independent of timing',()=>{const gate=latestGate();const old=gate.next(),current=gate.next();expect(gate.valid(current)).toBe(true);expect(gate.valid(old)).toBe(false)})
 it('blocks duplicate pending submission',()=>{const g=submissionGate();expect(g.start()).toBe(true);expect(g.start()).toBe(false);g.end();expect(g.start()).toBe(true)})
})
