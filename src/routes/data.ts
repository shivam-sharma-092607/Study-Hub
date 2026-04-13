import express from 'express';
import authMiddleware, { AuthRequest } from '../middleware/authMiddleware.js';
import { supabase } from '../lib/supabase.js';

const router = express.Router();

// Helper to map Supabase snake_case to Frontend camelCase
const mapResource = (r: any) => ({
  _id: r.id,
  userId: r.user_id,
  type: r.type,
  title: r.title,
  subject: r.subject,
  module: r.module,
  url: r.url,
  isGlobal: r.is_global,
  creatorRole: r.creator_role || 'user',
  createdAt: r.created_at
});

const mapTask = (t: any) => ({
  id: t.id,
  uid: t.user_id,
  title: t.title,
  description: t.description,
  deadline: t.deadline,
  priority: t.priority,
  status: t.status,
  createdAt: t.created_at
});

const mapMark = (m: any) => ({
  id: m.id,
  userId: m.user_id,
  subject: m.subject,
  semester: m.semester,
  assessments: m.assessments?.map((a: any) => ({
    type: a.type,
    name: a.name,
    score: a.score,
    total: a.total,
    weightage: a.weightage,
    classAvg: a.class_avg
  })) || [],
  createdAt: m.created_at
});

const mapSchedule = (s: any) => ({
  id: s.id,
  uid: s.user_id,
  type: s.type || 'class',
  day: s.day,
  date: s.date,
  startTime: s.start_time,
  endTime: s.end_time,
  subject: s.subject,
  location: s.location
});

// Resources
router.get('/resources', authMiddleware, async (req: AuthRequest, res) => {
  try {
    const { data, error } = await supabase
      .from('resources')
      .select('*')
      .or(`is_global.eq.true,user_id.eq.${req.user.userId}`)
      .order('created_at', { ascending: false });

    if (error) throw error;
    res.json(data.map(mapResource));
  } catch (err) {
    res.status(500).json({ message: 'Error fetching resources' });
  }
});

router.post('/resources', authMiddleware, async (req: AuthRequest, res) => {
  try {
    const { type, title, subject, module, url, isGlobal } = req.body;
    const globalFlag = req.user.role === 'admin' ? isGlobal : false;

    const { data, error } = await supabase
      .from('resources')
      .insert({
        user_id: req.user.userId,
        type,
        title,
        subject,
        module,
        url,
        is_global: globalFlag,
        creator_role: req.user.role
      })
      .select()
      .single();

    if (error) throw error;
    res.json(mapResource(data));
  } catch (err) {
    res.status(500).json({ message: 'Error creating resource' });
  }
});

router.delete('/resources/:id', authMiddleware, async (req: AuthRequest, res) => {
  try {
    const { data: resource, error: fetchError } = await supabase
      .from('resources')
      .select('*')
      .eq('id', req.params.id)
      .single();

    if (fetchError || !resource) return res.status(404).json({ message: 'Resource not found' });

    if (resource.user_id !== req.user.userId && req.user.role !== 'admin') {
      return res.status(403).json({ message: 'Not authorized' });
    }

    const { error: deleteError } = await supabase
      .from('resources')
      .delete()
      .eq('id', req.params.id);

    if (deleteError) throw deleteError;
    res.json({ message: 'Resource deleted' });
  } catch (err) {
    res.status(500).json({ message: 'Error deleting resource' });
  }
});

// Tasks
router.get('/tasks', authMiddleware, async (req: AuthRequest, res) => {
  try {
    const { data, error } = await supabase
      .from('tasks')
      .select('*')
      .eq('user_id', req.user.userId)
      .order('created_at', { ascending: false });

    if (error) throw error;
    res.json(data.map(mapTask));
  } catch (err) {
    res.status(500).json({ message: 'Error fetching tasks' });
  }
});

router.post('/tasks', authMiddleware, async (req: AuthRequest, res) => {
  try {
    const { title, description, deadline, priority, status } = req.body;
    const { data, error } = await supabase
      .from('tasks')
      .insert({
        user_id: req.user.userId,
        title,
        description,
        deadline,
        priority,
        status
      })
      .select()
      .single();

    if (error) throw error;
    res.json(mapTask(data));
  } catch (err) {
    res.status(500).json({ message: 'Error creating task' });
  }
});

router.patch('/tasks/:id', authMiddleware, async (req: AuthRequest, res) => {
  try {
    const { title, description, deadline, priority, status } = req.body;
    const { data, error } = await supabase
      .from('tasks')
      .update({
        title,
        description,
        deadline,
        priority,
        status
      })
      .eq('id', req.params.id)
      .eq('user_id', req.user.userId)
      .select()
      .single();

    if (error) throw error;
    res.json(mapTask(data));
  } catch (err) {
    res.status(500).json({ message: 'Error updating task' });
  }
});

router.delete('/tasks/:id', authMiddleware, async (req: AuthRequest, res) => {
  try {
    const { error } = await supabase
      .from('tasks')
      .delete()
      .eq('id', req.params.id)
      .eq('user_id', req.user.userId);

    if (error) throw error;
    res.json({ message: 'Task deleted' });
  } catch (err) {
    res.status(500).json({ message: 'Error deleting task' });
  }
});

// Marks
router.get('/marks', authMiddleware, async (req: AuthRequest, res) => {
  try {
    const { data, error } = await supabase
      .from('marks')
      .select('*, assessments(*)')
      .eq('user_id', req.user.userId)
      .order('created_at', { ascending: false });

    if (error) throw error;
    res.json(data.map(mapMark));
  } catch (err) {
    res.status(500).json({ message: 'Error fetching marks' });
  }
});

router.post('/marks', authMiddleware, async (req: AuthRequest, res) => {
  try {
    const { subject, semester, assessment } = req.body;
    
    // 1. Find or create mark entry
    let { data: mark, error: markError } = await supabase
      .from('marks')
      .select('*')
      .eq('user_id', req.user.userId)
      .eq('subject', subject)
      .eq('semester', semester)
      .single();

    if (!mark) {
      const { data: newMark, error: createMarkError } = await supabase
        .from('marks')
        .insert({
          user_id: req.user.userId,
          subject,
          semester
        })
        .select()
        .single();
      
      if (createMarkError) throw createMarkError;
      mark = newMark;
    }

    // 2. Upsert assessment
    const { error: assessmentError } = await supabase
      .from('assessments')
      .upsert({
        mark_id: mark.id,
        name: assessment.name,
        type: assessment.type,
        score: assessment.score,
        total: assessment.total,
        weightage: assessment.weightage,
        class_avg: assessment.classAvg || 0
      }, { onConflict: 'mark_id,name' });

    if (assessmentError) throw assessmentError;

    // 3. Return full mark with assessments
    const { data: finalMark, error: finalError } = await supabase
      .from('marks')
      .select('*, assessments(*)')
      .eq('id', mark.id)
      .single();

    if (finalError) throw finalError;
    res.json(mapMark(finalMark));
  } catch (err) {
    console.error('Error saving mark:', err);
    res.status(500).json({ message: 'Error saving mark' });
  }
});

router.delete('/marks/:id', authMiddleware, async (req: AuthRequest, res) => {
  try {
    const { error } = await supabase
      .from('marks')
      .delete()
      .eq('id', req.params.id)
      .eq('user_id', req.user.userId);

    if (error) throw error;
    res.json({ message: 'Mark deleted' });
  } catch (err) {
    res.status(500).json({ message: 'Error deleting mark' });
  }
});

router.patch('/marks/:id', authMiddleware, async (req: AuthRequest, res) => {
  try {
    const { subject, semester } = req.body;
    const { data, error } = await supabase
      .from('marks')
      .update({ subject, semester })
      .eq('id', req.params.id)
      .eq('user_id', req.user.userId)
      .select('*, assessments(*)')
      .single();

    if (error) throw error;
    res.json(mapMark(data));
  } catch (err) {
    res.status(500).json({ message: 'Error updating mark' });
  }
});

// Schedule
router.get('/schedule', authMiddleware, async (req: AuthRequest, res) => {
  try {
    const { data, error } = await supabase
      .from('schedules')
      .select('*')
      .eq('user_id', req.user.userId);

    if (error) throw error;
    res.json(data.map(mapSchedule));
  } catch (err) {
    res.status(500).json({ message: 'Error fetching schedule' });
  }
});

router.post('/schedule', authMiddleware, async (req: AuthRequest, res) => {
  try {
    const { subject, day, date, type, startTime, endTime, location } = req.body;
    const { data, error } = await supabase
      .from('schedules')
      .insert({
        user_id: req.user.userId,
        subject,
        day,
        date,
        type: type || 'class',
        start_time: startTime,
        end_time: endTime,
        location
      })
      .select()
      .single();

    if (error) {
      console.error('Supabase error creating schedule:', error);
      throw error;
    }
    res.json(mapSchedule(data));
  } catch (err: any) {
    console.error('Error in POST /schedule:', err);
    res.status(500).json({ 
      message: 'Error creating schedule entry',
      error: err.message || String(err)
    });
  }
});

router.delete('/schedule/:id', authMiddleware, async (req: AuthRequest, res) => {
  try {
    const { error } = await supabase
      .from('schedules')
      .delete()
      .eq('id', req.params.id)
      .eq('user_id', req.user.userId);

    if (error) throw error;
    res.json({ message: 'Schedule entry deleted' });
  } catch (err) {
    res.status(500).json({ message: 'Error deleting schedule entry' });
  }
});

export default router;
