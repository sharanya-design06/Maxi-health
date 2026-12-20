const actions = ['idle','wave','listen','think','empathy','happy','breathe','celebrate'];
function validateActions(actionsIn) {
  const allowed = new Set(['set_companion_action','start_breathing','start_grounding','open_journal','log_mood','add_todo','create_reminder']);
  return (Array.isArray(actionsIn) ? actionsIn : []).filter(a => {
    if (!a || !allowed.has(a.tool)) { if (a?.tool) console.log('blocked_tool', a.tool); return false; }
    const args = a.args || {};
    switch (a.tool) {
      case 'set_companion_action': return actions.includes(args.action);
      case 'start_breathing': return !args.pattern || ['box','4-7-8','calm'].includes(args.pattern);
      case 'start_grounding': return Object.keys(args).length === 0;
      case 'open_journal': return args.prompt === undefined || (typeof args.prompt === 'string' && args.prompt.length <= 200);
      case 'log_mood': return Number.isInteger(args.mood) && args.mood >= 1 && args.mood <= 5;
      case 'add_todo': return typeof args.title === 'string' && args.title.length <= 120 && (args.deadline === undefined || /^\d{4}-\d{2}-\d{2}/.test(args.deadline));
      case 'create_reminder': return typeof args.text === 'string' && args.text.length <= 120 && typeof args.when === 'string' && !Number.isNaN(Date.parse(args.when));
      default: return false;
    }
  });
}
module.exports = { validateActions };
