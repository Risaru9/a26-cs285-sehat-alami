import patientFeatureModel from '../models/patientFeatureModel.js';
import predictionApiService from './predictionApiService.js';
import pool from '../config/database.js';
import predictionClient from '../config/predictionClient.js';
import AppError from '../utils/AppError.js';
import { calculatePatientFeatures } from './patientFeatureService.js';
import { dateOnlySchema } from '../validators/commonValidator.js';

const wibToday = () => new Intl.DateTimeFormat('sv-SE', {
  timeZone:'Asia/Jakarta',year:'numeric',month:'2-digit',day:'2-digit'
}).format(new Date());
const shiftDate = (date, days) => {
  const value = new Date(date + 'T12:00:00Z');
  value.setUTCDate(value.getUTCDate() + days);
  return value.toISOString().slice(0,10);
};
const featureKeys = ['distinct_visit_count','days_since_last_visit','median_visit_interval_days','data_sufficient'];
const equalFeatures = (left,right) => Boolean(left && right && featureKeys.every(key => left[key] === right[key]));
const rankScores = rows => {
  const scored = rows.filter(row => row.score !== null).sort((a,b) =>
    b.score-a.score || String(a.id).localeCompare(String(b.id), 'en', { numeric:true }));
  return new Set(scored.slice(0,Math.ceil(scored.length*.1)).map(row=>String(row.id)));
};

export function validatePredictionDate(date) {
  if(dateOnlySchema.required().validate(date).error || date>wibToday()) {
    throw new AppError('Tanggal acuan harus valid dan tidak melebihi hari ini',400,'INVALID_DATE');
  }
  return date;
}
async function dataCoverage(db=pool) {
  const {rows:[row]}=await db.query(`
    SELECT MAX(service_date)::text AS observation_end,
      GREATEST(MAX(service_date),(SELECT max((created_at AT TIME ZONE 'Asia/Jakarta')::date)
      FROM patients WHERE (created_at AT TIME ZONE 'Asia/Jakarta')::date<=$1::date))::text AS latest_data_date
    FROM medical_records WHERE record_status='completed' AND service_date<=$1::date
  `,[wibToday()]);
  return row;
}
async function featureCohort(referenceDate, db=pool) {
  const {rows}=await db.query(`
    SELECT p.id,p.patient_code,p.name,p.phone,p.source_age AS profile_age,
      COALESCE(array_agg(DISTINCT m.service_date::text) FILTER(WHERE m.service_date IS NOT NULL),'{}') AS dates
    FROM patients p LEFT JOIN medical_records m
      ON m.patient_id=p.id AND m.record_status='completed' AND m.service_date<=$1::date
    WHERE (p.created_at AT TIME ZONE 'Asia/Jakarta')::date<=$1::date
    GROUP BY p.id ORDER BY p.id
  `,[referenceDate]);
  return rows.map(({dates,...patient})=>({
    ...patient, feature:calculatePatientFeatures({visitDates:dates,referenceDate})
  }));
}
function scoreStatus(row) {
  if(row.data_sufficient===false) return 'insufficient';
  if(row.prediction_status==='failed') return 'failed';
  if(row.prediction_status==='success' && row.return_probability!==null) return 'scored';
  return 'not_calculated';
}
export async function readPredictionSnapshot(requestedDate, runId=null) {
  if(requestedDate!==undefined) validatePredictionDate(requestedDate);
  const coverage=await dataCoverage();
  const {rows:[run]}=await pool.query(`
    SELECT id,reference_date::text,model_version,generated_at,observed_through::text,is_simulated
    FROM prediction_runs WHERE reference_date<=$1::date AND ($2::date IS NULL OR reference_date=$2::date)
      AND ($3::bigint IS NULL OR id=$3::bigint)
    ORDER BY reference_date DESC,generated_at DESC,id DESC LIMIT 1
  `,[wibToday(),requestedDate??null,runId]);
  const referenceDate=requestedDate||run?.reference_date||coverage.latest_data_date||wibToday();
  const cohort=await featureCohort(referenceDate);
  const current=new Map(cohort.map(row=>[String(row.id),row.feature]));
  let rows;
  if(run) {
    const stored=await pool.query(`
      SELECT p.id,p.patient_code,p.name,p.phone,p.source_age AS profile_age,
        r.features_snapshot,r.return_probability,r.prediction_reason,r.prediction_status,r.potential_customer,
        r.error_message,e.evaluation_status,e.actual_return
      FROM return_predictions r JOIN patients p ON p.id=r.patient_id
      LEFT JOIN prediction_evaluations e ON e.prediction_id=r.id
      WHERE r.run_id=$1 ORDER BY r.return_probability DESC NULLS LAST,p.id
    `,[run.id]);
    rows=stored.rows.map(({features_snapshot,...row})=>{
      const feature=features_snapshot||{};
      const is_stale=!equalFeatures(feature,current.get(String(row.id)));
      current.delete(String(row.id));
      return {...row,...feature,is_stale,return_probability:row.return_probability===null?null:Number(row.return_probability)};
    });
  } else {
    rows=cohort.map(({feature,...patient})=>({...patient,...feature,return_probability:null,
      prediction_status:null,prediction_reason:feature.data_sufficient?'Belum dihitung':'Riwayat kurang dari tiga tanggal kunjungan berbeda.',
      potential_customer:false,is_stale:false,evaluation_status:null,actual_return:null}));
  }
  rows=rows.map(row=>({...row,score_status:scoreStatus(row),potential_customer:row.potential_customer===true,
    last_visit:row.days_since_last_visit==null?null:shiftDate(referenceDate,-row.days_since_last_visit)}));
  const scored=rows.filter(row=>row.score_status==='scored');
  const priority=scored.filter(row=>row.potential_customer);
  const returned=scored.filter(row=>row.evaluation_status==='evaluated'&&row.actual_return===true).length;
  const notReturned=scored.filter(row=>row.evaluation_status==='evaluated'&&row.actual_return===false).length;
  const changed=run?current.size+rows.filter(row=>row.is_stale).length:0;
  const newerData=Boolean(run&&coverage.latest_data_date&&coverage.latest_data_date>referenceDate);
  const targetEnd=shiftDate(referenceDate,30);
  const forecastExpired=Boolean(run&&wibToday()>targetEnd);
  return {
    run_id:run?.id??null,reference_date:referenceDate,model_version:run?.model_version??null,
    generated_at:run?.generated_at??null,is_simulated:run?.is_simulated??(process.env.DATA_SOURCE_SIMULATED==='true'),
    total_patients:rows.length,evaluated:scored.length,potential:priority.length,not_potential:scored.length-priority.length,
    insufficient:rows.filter(row=>row.score_status==='insufficient').length,
    failed:rows.filter(row=>row.score_status==='failed').length,
    not_calculated:rows.filter(row=>row.score_status==='not_calculated').length,
    ranking_rule:'top_10_percent',changed_patients:changed,newer_data_available:newerData,
    needs_refresh:!run||changed>0||newerData||forecastExpired,forecast_expired:forecastExpired,
    ...coverage,target_start_date:shiftDate(referenceDate,1),target_end_date:targetEnd,
    observed_through:run?.observed_through??null,
    evaluation_returned:returned,evaluation_not_returned:notReturned,evaluation_pending:scored.length-returned-notReturned,
    priority_returned:priority.filter(row=>row.evaluation_status==='evaluated'&&row.actual_return===true).length,
    priority_evaluated:priority.filter(row=>row.evaluation_status==='evaluated').length,
    patients:rows
  };
}

export async function runPredictionSnapshot(referenceDate) {
  validatePredictionDate(referenceDate);
  const client=await pool.connect();
  let locked=false;
  let transaction=false;
  let runId;
  try {
    const {rows:[{acquired}]}=await client.query('SELECT pg_try_advisory_lock(26121901) AS acquired');
    if(!acquired) throw new AppError('Prediksi sedang diproses',409,'PREDICTION_RUNNING');
    locked=true;
    let health;
    try { health=(await predictionClient.get('/health')).data; }
    catch { throw new AppError('Layanan prediksi tidak dapat dihubungi. Hasil terakhir tetap tersedia.',503,'PREDICTION_UNAVAILABLE'); }
    if(!health?.model_loaded||typeof health.model_version!=='string'||!health.model_version||health.model_version.length>50)
      throw new AppError('Model prediksi belum tersedia. Hasil terakhir tetap tersedia.',503,'PREDICTION_UNAVAILABLE');
    const version=health.model_version,cohort=await featureCohort(referenceDate,client);
    let simulation;
    for(let start=0;start<cohort.length;start+=5) {
      await Promise.all(cohort.slice(start,start+5).map(async patient=>{
        patient.score=null;patient.status='success';
        if(!patient.feature.data_sufficient){patient.reason='Riwayat kurang dari tiga tanggal kunjungan berbeda.';return;}
        const {distinct_visit_count,days_since_last_visit,median_visit_interval_days}=patient.feature;
        try {
          const result=await predictionApiService.predictReturnProbability({
            patient_id:patient.id,reference_date:referenceDate,
            features:{distinct_visit_count,days_since_last_visit,median_visit_interval_days},data_sufficient:true
          });
          if(result.data_status!=='sufficient'||!Number.isFinite(result.score)||result.score<0||result.score>1||
            result.model_version!==version||String(result.patient_id)!==String(patient.id)||
            result.reference_date!==referenceDate||result.horizon_days!==30||
            typeof result.reason!=='string'||!result.reason.trim()||typeof result.is_simulated!=='boolean'||
            (simulation!==undefined&&simulation!==result.is_simulated)) throw new Error('Invalid prediction response');
          simulation=result.is_simulated;patient.score=Number(result.score.toFixed(4));patient.reason=result.reason;
        } catch {
          patient.status='failed';patient.reason='Skor gagal dihitung. Jalankan prediksi ulang.';
        }
      }));
    }
    if (cohort.some(patient => patient.status === 'failed') && !cohort.some(patient => patient.score !== null)) {
      throw new AppError('Semua skor gagal dihitung oleh layanan prediksi. Hasil terakhir tetap tersedia.', 503, 'PREDICTION_UNAVAILABLE');
    }
    const priorities=rankScores(cohort);
    const simulated=simulation??(process.env.DATA_SOURCE_SIMULATED==='true');
    await client.query('BEGIN');transaction=true;
    const {rows:[run]}=await client.query('INSERT INTO prediction_runs(reference_date,model_version,is_simulated) VALUES($1,$2,$3) RETURNING id,generated_at',[referenceDate,version,simulated]);
    runId=run.id;
    for(const patient of cohort) {
      const f=patient.feature;
      const {rows:[feature]}=await client.query(`
        INSERT INTO patient_features(patient_id,reference_date,distinct_visit_count,days_since_last_visit,median_visit_interval_days,data_sufficient)
        VALUES($1,$2,$3,$4,$5,$6) ON CONFLICT(patient_id,reference_date) DO UPDATE SET
        distinct_visit_count=EXCLUDED.distinct_visit_count,days_since_last_visit=EXCLUDED.days_since_last_visit,
        median_visit_interval_days=EXCLUDED.median_visit_interval_days,data_sufficient=EXCLUDED.data_sufficient RETURNING id
      `,[patient.id,referenceDate,f.distinct_visit_count,f.days_since_last_visit,f.median_visit_interval_days,f.data_sufficient]);
      const {rows:[prediction]}=await client.query(`
        INSERT INTO return_predictions(patient_id,feature_id,model_version,reference_date,prediction_window_days,
          return_probability,potential_customer,data_sufficient,prediction_status,prediction_reason,is_simulated,completed_at,run_id,features_snapshot,error_message)
        VALUES($1,$2,$3,$4,30,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14) RETURNING id
      `,[patient.id,feature.id,version,referenceDate,patient.score,patient.score===null?null:priorities.has(String(patient.id)),
        f.data_sufficient,patient.status,patient.reason,simulated,run.generated_at,run.id,JSON.stringify(f),
        patient.status==='failed'?'PREDICTION_FAILED':null]);
      if(patient.score!==null) await client.query(`
        INSERT INTO prediction_evaluations(prediction_id,evaluation_status,target_start_date,target_end_date)
        VALUES($1,'pending',$2::date+1,$2::date+30)
      `,[prediction.id,referenceDate]);
    }
    await client.query('COMMIT');transaction=false;
  } catch(error) {
    if(transaction) await client.query('ROLLBACK');
    throw error;
  } finally {
    if(locked) await client.query('SELECT pg_advisory_unlock(26121901)');
    client.release();
  }
  return readPredictionSnapshot(referenceDate,runId);
}

export async function evaluatePredictionSnapshot(runId, observedThrough) {
  validatePredictionDate(observedThrough);
  const client=await pool.connect();
  let referenceDate;
  try {
    await client.query('BEGIN');
    const {rows:[run]}=await client.query('SELECT reference_date::text,observed_through::text FROM prediction_runs WHERE id=$1 FOR UPDATE',[runId]);
    if(!run) throw new AppError('Hasil prediksi tidak ditemukan',404,'PREDICTION_NOT_FOUND');
    referenceDate=run.reference_date;
    const coverage=await dataCoverage(client);
    if(observedThrough<referenceDate||!coverage.observation_end||observedThrough>coverage.observation_end||
      (run.observed_through&&observedThrough<run.observed_through))
      throw new AppError('Tanggal observasi harus mencakup tanggal acuan dan berada dalam cakupan catatan yang tersedia',400,'INVALID_OBSERVATION');
    await client.query(`
      WITH actual AS (
        SELECT e.id,
          EXISTS(SELECT 1 FROM medical_records m WHERE m.patient_id=r.patient_id AND m.record_status='completed'
            AND m.service_date BETWEEN e.target_start_date AND LEAST(e.target_end_date,$2::date)) AS returned,
          $2::date>=e.target_end_date AS mature
        FROM prediction_evaluations e JOIN return_predictions r ON r.id=e.prediction_id WHERE r.run_id=$1
      )
      UPDATE prediction_evaluations e SET actual_return=CASE WHEN actual.returned THEN true WHEN actual.mature THEN false ELSE NULL END,
        evaluation_status=CASE WHEN actual.returned OR actual.mature THEN 'evaluated' ELSE 'pending' END,
        evaluated_at=CASE WHEN actual.returned OR actual.mature THEN now() ELSE NULL END
      FROM actual WHERE e.id=actual.id
    `,[runId,observedThrough]);
    await client.query('UPDATE prediction_runs SET observed_through=$2 WHERE id=$1',[runId,observedThrough]);
    await client.query('COMMIT');
  } catch(error) {await client.query('ROLLBACK');throw error;}
  finally{client.release();}
  return readPredictionSnapshot(referenceDate,runId);
}

class PredictionService {
  async preparePredictionBatch({ reference_date }) {
    const features = await patientFeatureModel.calculateAndSaveForAll({
      reference_date,
    });

    const eligibleFeatures = features.filter(
      (feature) => feature.data_sufficient
    );

    const insufficientFeatures = features.filter(
      (feature) => !feature.data_sufficient
    );

    return {
      reference_date,
      total_patients: features.length,
      eligible_patients: eligibleFeatures.length,
      insufficient_patients: insufficientFeatures.length,
      eligible_features: eligibleFeatures,
    };
  }

  async requestPrediction({ payload }) {
    return predictionApiService.predictReturnProbability(payload);
  }

  async processPatientPrediction({ patient_id, reference_date }) {
    const feature = await patientFeatureModel.calculateAndSave({
      patient_id,
      reference_date,
    });

    if (!feature) {
      return {
        status: 'skipped',
        reason: 'PATIENT_NOT_FOUND',
      };
    }

    if (!feature.data_sufficient) {
      return {
        status: 'skipped',
        reason: 'INSUFFICIENT_VISIT_DATA',
        feature,
      };
    }

    return {
      status: 'ready',
      message: 'Fitur pasien siap dikirim ke layanan prediksi',
      feature,
    };
  }
}

export default new PredictionService();
