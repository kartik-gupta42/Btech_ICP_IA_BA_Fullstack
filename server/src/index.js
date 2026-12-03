import 'dotenv/config'; import mongoose from 'mongoose'; import cron from 'node-cron'; import app from './app.js'; import {Schedule} from './models.js';
const port=process.env.PORT||5000; if(!process.env.JWT_SECRET) console.warn('WARNING: JWT_SECRET is not set. Configure server/.env before production use.');
mongoose.connect(process.env.MONGO_URI||'mongodb://127.0.0.1:27017/focus-mode').then(()=>console.log('MongoDB connected')).catch(e=>console.error('MongoDB unavailable:',e.message));
cron.schedule('* * * * *',async()=>{const now=new Date(),day=now.getDay(),time=now.toTimeString().slice(0,5);const due=await Schedule.find({enabled:true,days:day,startTime:time});for(const s of due){s.lastRunAt=now;await s.save();console.log(`Schedule ${s.id} is due; agent must be connected to start safely.`)}});
app.listen(port,()=>console.log(`Focus Mode API on :${port}`));
