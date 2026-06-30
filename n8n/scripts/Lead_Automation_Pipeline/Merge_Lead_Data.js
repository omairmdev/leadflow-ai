// Merge AI classification with original lead data
const leadData = $('Sanitise Lead Data').item.json;
const ai = $json.output || $json;

return {
  json: {
    ...leadData,
    leadQuality: ai.quality,
    aiReason: ai.reason,
    aiUrgency: ai.urgency
  }
};