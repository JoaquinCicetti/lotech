# Cleaning and care

::: warning Recommendations to confirm with Lotec
The code says nothing about cleaning. This page is general good practice for a mechanism of this kind: a dosing wheel, a scale, a grinder and an elevator. Confirm the cleaning products, the intervals and how to take each part apart with [Lotec](https://www.instagram.com/lotec.t4/), who designed and built the machine.
:::

::: danger Power off first
Before cleaning, follow the [lockout steps](../guide/safety#lockout): stop the machine, wait until the grinder blade is still, unplug the mains and the 12 V supply, and keep the plug with you.
:::

## Between batches

- Remove the jar and check that the transfer area and the scale have no pills or fragments left.
- Remove dust from the scale's plate with a dry brush. Do not press on the plate: the load cell can be damaged by force, and anything resting on it changes the zero.
- Check the [CSV report](../reference/csv-format) for weights near 0 g or about twice the normal weight. They may mean a slot is jammed or dirty.

## When changing product

Different products must not mix. Before a batch of another product:

1. Empty the dosing wheel and its hopper.
2. Clean the wheel and its slots.
3. Clean the scale's plate and the transfer path.
4. Clean the grinder and its chamber, where powder collects.
5. Let everything dry completely before reassembling.

How to take the wheel and the grinder apart, and which products are safe for their materials, is to confirm with Lotec.

## Regularly

| Part | What to do |
| --- | --- |
| Distance sensor | Keep its window clean and dry. Dust can confuse it, and the elevator's safety depends on it. Check that the distance in **Registro** (log) is right with the elevator at the top and at the bottom. |
| Elevator | Remove powder from its guides. Check that it moves smoothly in **Manual**, without noise or jerks. |
| Dosing wheel | Check that it turns freely and that no slot is worn or blocked. |
| Solenoids | Check that both pushers move fully and return. |
| Grinder | Check the blade for wear and the mounting for looseness. Replacement intervals are to confirm with Lotec. |
| Cables and connectors | Look for loose connectors, worn insulation and powder near the electronics, especially the emergency button's wiring. |

Intervals are to confirm with Lotec and depend on how much the machine is used.

## What to avoid

- Liquids on or near the electronics, the motors, the drivers, the load cell's amplifier and the power supply.
- Compressed air pointed at the electronics, which can push powder into connectors.
- Leaning on the scale or the elevator.
- Cleaning with the machine powered, even in **Manual**.

## After cleaning

1. Reconnect the power with the scale empty. The controller sets the scale to zero when it starts.
2. In **Manual**, check that the elevator stops by itself at both ends and that the distances are right.
3. Press **1 pastilla** (one pill) and check that the wheel turns one slot.
4. Check the scale with a known weight. If it is off, see [Calibration](./calibration).
5. Run one batch with the grinder unplugged before going back to production.
