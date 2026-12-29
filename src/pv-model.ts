// Compact cubic polynomial surrogate fitted to Solar Studio historical-extended-hourly.csv.
// Inputs: POA irradiance (W/m^2), module temperature (deg C), soiling ratio (0..1).
// Labels are Solar Studio simulation outputs, not independent field measurements.
const powers = [[1,0,0],[0,1,0],[0,0,1],[2,0,0],[1,1,0],[1,0,1],[0,2,0],[0,1,1],[0,0,2],[3,0,0],[2,1,0],[2,0,1],[1,2,0],[1,1,1],[1,0,2],[0,3,0],[0,2,1],[0,1,2],[0,0,3]] as const
const means = [228.01780909696762,34.54549171353057,0.973062864845343,140754.10061484287,10428.025134961399,221.86048061661282,1308.6485411611084,33.52623265173085,0.9472942964923499,97210540.01186866,6709438.6254126765,137054.21032800712,497503.97359080025,10128.604179717284,215.9674541462098,53953.54701570743,1267.465450417327,32.552900523804354,0.9226286963135545]
const scales = [297.9294872104099,10.735806603674613,0.02104655675719584,226612.68544085027,14909.651964525374,290.322687262621,826.1574161374739,10.206468029090415,0.04047568394330619,181311701.95140898,11528873.08894355,221159.39254262508,794045.4661823162,14474.370459075999,283.21318322054145,52057.392381381214,794.3049861069743,9.756291615193815,0.05841799101143666]
const coefficients = [56.473768826483514,3.278384658445639,0.18134427955333843,5.8045901034831635,-5.522562154557997,54.13602307671099,-4.4828489995223055,1.417079083487488,0.020326960100837944,-2.6989704159980414,-0.6630340135639919,2.307960771845947,-8.241753482829719,-9.02216277178944,51.87789563841471,8.026776869254586,-7.169567367442576,-0.4236003558754971,-0.17200003927944243]
const intercept = 112.25700790394775

export const PV_PREDICTION_ID = '__pv_model_prediction'
export const PV_MEASURED_ID = '__pv_measured_power'
export const PV_ERROR_ID = '__pv_model_error'
export const PV_REQUIRED_FIELDS = ['pv_poa_wm2', 'pv_module_temp_c', 'pv_soiling_ratio', 'pv_voltage_v', 'pv_current_a'] as const
export type PvComparison = { predictedW:number|null; measuredW:number|null; errorW:number|null; missing:string[] }

export function pvComparison(frame:Record<string, unknown>):PvComparison {
  const poa = frame.pv_poa_wm2
  const temp = frame.pv_module_temp_c
  const soiling = frame.pv_soiling_ratio
  const voltage = frame.pv_voltage_v
  const current = frame.pv_current_a
  const valid = (x:unknown):x is number => typeof x === 'number' && Number.isFinite(x)
  const missing = PV_REQUIRED_FIELDS.filter(field => !valid(frame[field]))
  let predictedW:number|null = null
  if (valid(poa) && valid(temp) && valid(soiling) && poa >= 0 && poa <= 1224 && temp >= 17.3 && temp <= 71.1 && soiling >= 0.909 && soiling <= 1) {
    const raw = [poa,temp,soiling]
    let prediction = intercept
    for (let i=0;i<powers.length;i++) {
      const [a,b,c] = powers[i]
      const term = raw[0] ** a * raw[1] ** b * raw[2] ** c
      prediction += ((term-means[i])/scales[i]) * coefficients[i]
    }
    if (Number.isFinite(prediction)) predictedW = Math.max(0,prediction)
  }
  const measuredW = valid(voltage) && valid(current) ? voltage*current : null
  return {predictedW, measuredW, errorW:predictedW !== null && measuredW !== null ? measuredW-predictedW : null, missing}
}
