/**
 * Configurable Food Safety Rules for FoodBridge.
 * Enforces basic hygiene thresholds and surfaces mandatory human-inspection disclaimers.
 */
const FOOD_SAFETY_RULES = {
  maxHoursRoomTempCooked: 4,
  maxHoursHotHeldCooked: 6,
  maxHoursRefrigeratedCooked: 24,
  maxHoursDairyRefrigerated: 24,
  minCollectionBufferMinutes: 15,
};

function evaluateFoodSafety({
  foodCategory,
  preparationTime,
  safeCollectionDeadline,
  storageMethod,
  safetyAcknowledged,
}) {
  const errors = [];
  const warnings = [];
  const now = new Date();
  const prepDate = new Date(preparationTime);
  const deadlineDate = new Date(safeCollectionDeadline);

  if (!safetyAcknowledged) {
    errors.push('Donor must explicitly acknowledge food handling and safety compliance.');
  }
  if (Number.isNaN(prepDate.getTime())) {
    errors.push('Valid food preparation date and time is required.');
  }
  if (Number.isNaN(deadlineDate.getTime())) {
    errors.push('Valid safe collection deadline is required.');
  }

  if (!errors.length) {
    if (prepDate > new Date(now.getTime() + 5 * 60 * 1000)) {
      errors.push('Preparation time cannot be in the future.');
    }
    if (deadlineDate <= new Date(now.getTime() + FOOD_SAFETY_RULES.minCollectionBufferMinutes * 60 * 1000)) {
      errors.push(
        `Safe collection deadline must be at least ${FOOD_SAFETY_RULES.minCollectionBufferMinutes} minutes from now.`
      );
    }
    if (deadlineDate <= prepDate) {
      errors.push('Safe collection deadline must be after preparation time.');
    }

    const totalShelfHours = (deadlineDate - prepDate) / (1000 * 60 * 60);

    if (foodCategory === 'Cooked Meals') {
      if (storageMethod === 'Room Temperature (Dry)' && totalShelfHours > FOOD_SAFETY_RULES.maxHoursRoomTempCooked) {
        errors.push(
          `Cooked meals stored at room temperature cannot exceed ${FOOD_SAFETY_RULES.maxHoursRoomTempCooked} hours from preparation to collection.`
        );
      }
      if (storageMethod === 'Hot-Held (>60C)' && totalShelfHours > FOOD_SAFETY_RULES.maxHoursHotHeldCooked) {
        warnings.push(
          `Hot-held cooked meals exceed ${FOOD_SAFETY_RULES.maxHoursHotHeldCooked} hours; verify core temperature (>60°C) before pickup.`
        );
      }
      if (storageMethod === 'Refrigerated (<5C)' && totalShelfHours > FOOD_SAFETY_RULES.maxHoursRefrigeratedCooked) {
        warnings.push(
          `Refrigerated cooked meals exceed ${FOOD_SAFETY_RULES.maxHoursRefrigeratedCooked} hours; inspect smell, packaging, and cold chain.`
        );
      }
    }

    if (foodCategory === 'Dairy & Perishables') {
      if (storageMethod === 'Room Temperature (Dry)') {
        errors.push('Dairy & Perishables cannot be listed under Room Temperature storage.');
      }
      if (storageMethod === 'Refrigerated (<5C)' && totalShelfHours > FOOD_SAFETY_RULES.maxHoursDairyRefrigerated) {
        warnings.push('Perishable dairy window exceeds 24 hours; verify use-by label and cold storage at pickup.');
      }
    }
  }

  warnings.push(
    'Human verification required: Appearance alone does not guarantee food safety. Recipients and volunteers must verify temperature, packaging, and applicable FSSAI/local food safety standards at pickup.'
  );

  return {
    isValid: errors.length === 0,
    errors,
    warnings,
    rulesApplied: FOOD_SAFETY_RULES,
  };
}

module.exports = { FOOD_SAFETY_RULES, evaluateFoodSafety };
