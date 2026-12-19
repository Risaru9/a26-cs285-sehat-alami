import pool from '../config/database.js';
import dashboardModel from '../models/dashboardModel.js';
import { readPredictionSnapshot } from './predictionService.js';

const dateOnly=(date)=>date.toISOString().slice(0,10);
export function wibToday(){return new Intl.DateTimeFormat('sv-SE',{timeZone:'Asia/Jakarta',year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date());}
const shift=(date,days)=>{const value=new Date(date+'T12:00:00Z');value.setUTCDate(value.getUTCDate()+days);return dateOnly(value);};
export async function summaryFor(date_from,date_to){
  const [summary,customers,services]=await Promise.all([
    dashboardModel.getSummary({date_from,date_to}),
    pool.query(`
      WITH first_visits AS (SELECT patient_id,MIN(service_date) AS first_date FROM medical_records WHERE record_status='completed' GROUP BY patient_id),
      period_visits AS (SELECT DISTINCT patient_id FROM medical_records WHERE record_status='completed' AND service_date BETWEEN $1::date AND $2::date)
      SELECT COUNT(*)::int AS unique_customers, COUNT(*) FILTER (WHERE first_date BETWEEN $1::date AND $2::date)::int AS new_visit_customers,
      COUNT(*) FILTER (WHERE first_date<$1::date)::int AS returning_customers FROM period_visits JOIN first_visits USING(patient_id)
    `,[date_from,date_to]),
    pool.query(`
      SELECT s.service_name AS name, COALESCE(b.total_bookings,0)::int AS total_bookings,COALESCE(b.absent_bookings,0)::int AS absent_bookings,
      COALESCE(m.completed_visits,0)::int AS completed_visits FROM services s
      LEFT JOIN (SELECT service_id,COUNT(*) AS total_bookings,COUNT(*) FILTER(WHERE attendance_status='absent') AS absent_bookings FROM bookings WHERE booking_date BETWEEN $1::date AND $2::date GROUP BY service_id) b ON b.service_id=s.id
      LEFT JOIN (SELECT service_id,COUNT(*) AS completed_visits FROM medical_records WHERE record_status='completed' AND service_date BETWEEN $1::date AND $2::date GROUP BY service_id) m ON m.service_id=s.id
      WHERE b.service_id IS NOT NULL OR m.service_id IS NOT NULL ORDER BY s.service_name
    `,[date_from,date_to])
  ]);
  return {period:{date_from,date_to,timezone:'Asia/Jakarta'},metrics:{...Object.fromEntries(Object.entries(summary).map(([key,value])=>[key,Number(value)])),...customers.rows[0]},services:services.rows};
}
export async function periodSummaries(){
  const today=wibToday(), start=today.slice(0,7)+'-01',prevEnd=shift(start,-1),prevStart=prevEnd.slice(0,7)+'-01';
  const matchedDays=Math.min(Number(today.slice(-2)),Number(prevEnd.slice(-2)));
  const currentMatched=start.slice(0,7)+'-'+String(matchedDays).padStart(2,'0'),previousMatched=prevStart.slice(0,7)+'-'+String(matchedDays).padStart(2,'0');
  const windows=[[today,today],[shift(today,-1),shift(today,-1)],[start,today],[prevStart,prevEnd],[shift(today,-29),today],[prevStart,previousMatched],[start,currentMatched]];
  return Promise.all([...new Map(windows.map(w=>[w.join('/'),w])).values()].map(([from,to])=>summaryFor(from,to)));
}
export async function predictionSummary(referenceDate){
  const snapshot=await readPredictionSnapshot(referenceDate);
  if(!snapshot.run_id)return undefined;
  const {run_id,model_version,reference_date,total_patients,evaluated,potential,not_potential,insufficient,failed,not_calculated,
    needs_refresh,forecast_expired,changed_patients,newer_data_available,latest_data_date,target_start_date,target_end_date,observed_through,
    evaluation_returned,evaluation_not_returned,evaluation_pending,priority_returned,priority_evaluated,generated_at,is_simulated}=snapshot;
  return {run_id,model_version,reference_date,total_patients,evaluated,potential,not_potential,insufficient,failed,not_calculated,
    needs_refresh,forecast_expired,changed_patients,newer_data_available,latest_data_date,target_start_date,target_end_date,observed_through,
    evaluation_returned,evaluation_not_returned,evaluation_pending,priority_returned,priority_evaluated,generated_at,is_simulated};
}
