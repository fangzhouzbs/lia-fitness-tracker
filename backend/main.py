"""
Lea Fitness Backend API
基于重要参数.txt的运动科学算法实现
"""

from fastapi import FastAPI, HTTPException, Depends
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from typing import Optional, List
from datetime import datetime, date
import mysql.connector
from mysql.connector import pooling
import os
import json

# 创建FastAPI应用
app = FastAPI(title="Lea Fitness API", version="1.0.0")

# 配置CORS
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# 数据库连接池配置
DB_CONFIG = {
    "host": os.getenv("DB_HOST", "localhost"),
    "port": int(os.getenv("DB_PORT", 3306)),
    "user": os.getenv("DB_USER", "lia_user"),
    "password": os.getenv("DB_PASSWORD", "LiaFit2024!"),
    "database": os.getenv("DB_NAME", "lia_fitness"),
    "pool_name": "lea_pool",
    "pool_size": 5
}

# 创建连接池
connection_pool = None

def get_db():
    """获取数据库连接"""
    global connection_pool
    if connection_pool is None:
        try:
            connection_pool = pooling.MySQLConnectionPool(**DB_CONFIG)
        except mysql.connector.Error as err:
            print(f"数据库连接错误: {err}")
            return None
    return connection_pool.get_connection()


# ==================== 数据模型 ====================

class SleepRecord(BaseModel):
    """睡眠记录模型"""
    date: str
    sleep_start: str  # 格式: "23:00"
    sleep_end: str    # 格式: "07:00"
    sleep_duration: float  # 小时
    sleep_quality: int     # 1-10


class EnergyRecord(BaseModel):
    """能量记录模型"""
    date: str
    morning_energy: int    # 1-10
    midday_energy: int     # 1-10
    evening_energy: int    # 1-10


class BodyMetrics(BaseModel):
    """身体指标模型"""
    date: str
    weight: float          # kg
    body_fat: float        # %
    muscle_mass: float     # kg
    water_content: float   # %


class NutritionRecord(BaseModel):
    """营养记录模型"""
    date: str
    calories: int          # kcal
    carbs: float           # g
    protein: float         # g
    fat: float             # g
    fiber: float           # g


class TrainingExercise(BaseModel):
    """训练动作模型"""
    name: str
    sets: int
    reps: int
    weight: float
    rpe: int


class TrainingRecord(BaseModel):
    """训练记录模型"""
    date: str
    training_types: List[str]  # ["strength", "cardio", "hiit"]
    duration: int              # 分钟
    rpe: int                   # 1-10
    exercises: List[TrainingExercise]


class StressRecoveryRecord(BaseModel):
    """压力与恢复记录模型"""
    date: str
    stress_level: int          # 1-10
    doms: int                  # 延迟性肌肉酸痛 1-10
    recovery_feel: int         # 主观恢复感受 1-10
    recovery_activities: List[str]


class DailyLogComplete(BaseModel):
    """完整每日记录"""
    user_id: int = 1
    sleep: SleepRecord
    energy: EnergyRecord
    body: BodyMetrics
    nutrition: NutritionRecord
    training: TrainingRecord
    stress_recovery: StressRecoveryRecord
    notes: Optional[str] = ""


# ==================== 核心算法实现 ====================

def calculate_training_load(training: TrainingRecord) -> int:
    """
    计算训练负荷 (Training Load)
    公式: 训练负荷 = 组数 × 次数 × 重量 × RPE
    
    Args:
        training: 训练记录
    
    Returns:
        训练负荷值
    """
    total_load = 0
    for exercise in training.exercises:
        exercise_load = exercise.sets * exercise.reps * exercise.weight * exercise.rpe
        total_load += exercise_load
    
    # 归一化到合理范围
    return int(total_load / 100)


def calculate_recovery_score(sleep: SleepRecord, stress_recovery: StressRecoveryRecord) -> float:
    """
    计算恢复评分 (Recovery Score)
    公式: RecoveryScore = 0.35×睡眠时长 + 0.25×睡眠质量 + 0.20×能量 - 0.10×压力 - 0.10×疲劳
    
    Args:
        sleep: 睡眠记录
        stress_recovery: 压力与恢复记录
    
    Returns:
        恢复评分 (0-10)
    """
    # 归一化睡眠时长到0-10范围
    sleep_duration_score = min(sleep.sleep_duration / 8.0 * 10, 10)
    
    # 压力和疲劳是负向指标
    stress_impact = (10 - stress_recovery.stress_level) / 10.0
    fatigue_impact = (10 - stress_recovery.doms) / 10.0
    
    recovery = (
        0.35 * sleep_duration_score +
        0.25 * sleep.sleep_quality +
        0.20 * stress_recovery.recovery_feel +
        0.10 * stress_impact +
        0.10 * fatigue_impact
    )
    
    return round(recovery, 1)


def calculate_fatigue_accumulation(training_load: int, stress_level: int) -> float:
    """
    计算疲劳积累 (Fatigue Accumulation)
    公式: 疲劳积累 = 训练负荷 × 训练天数 × 常数 + 压力影响
    
    Args:
        training_load: 训练负荷
        stress_level: 压力水平 (1-10)
    
    Returns:
        疲劳积累值
    """
    # 假设连续训练3天
    training_days = 3
    
    fatigue = (training_load * training_days / 100) + (stress_level * 0.5)
    return round(fatigue, 1)


def calculate_readiness_score(recovery_score: float, fatigue_accumulation: float) -> float:
    """
    计算准备度评分 (Readiness Score)
    公式: ReadinessScore = 0.5 × RecoveryScore + 0.5 × (10 - FatigueAccumulation)
    
    Args:
        recovery_score: 恢复评分
        fatigue_accumulation: 疲劳积累
    
    Returns:
        准备度评分 (0-10)
    """
    readiness = 0.5 * recovery_score + 0.5 * (10 - fatigue_accumulation)
    return round(min(max(readiness, 0), 10), 1)


# ==================== API 路由 ====================

@app.get("/")
async def root():
    """API根路径"""
    return {
        "message": "Lea Fitness API",
        "version": "1.0.0",
        "status": "running"
    }


@app.get("/health")
async def health_check():
    """健康检查"""
    try:
        conn = get_db()
        if conn:
            conn.close()
            return {"status": "healthy", "database": "connected"}
        return {"status": "healthy", "database": "disconnected"}
    except Exception as e:
        return {"status": "error", "message": str(e)}


@app.post("/daily-log")
async def save_daily_log(log: DailyLogComplete):
    """
    保存每日记录
    
    计算并保存:
    - 训练负荷 (Training Load)
    - 恢复评分 (Recovery Score)
    - 疲劳积累 (Fatigue Accumulation)
    - 准备度评分 (Readiness Score)
    """
    try:
        conn = get_db()
        if not conn:
            raise HTTPException(status_code=500, detail="数据库连接失败")
        
        cursor = conn.cursor()
        
        # 计算各项指标
        training_load = calculate_training_load(log.training)
        recovery_score = calculate_recovery_score(log.sleep, log.stress_recovery)
        fatigue_accumulation = calculate_fatigue_accumulation(
            training_load, 
            log.stress_recovery.stress_level
        )
        readiness_score = calculate_readiness_score(recovery_score, fatigue_accumulation)
        
        # 计算平均能量
        avg_energy = (log.energy.morning_energy + log.energy.midday_energy + log.energy.evening_energy) / 3
        
        # 保存到数据库 - 使用upsert操作（插入或更新）
        upsert_query = """
        INSERT INTO daily_metrics 
        (user_id, date, weight, body_fat, muscle_mass, water_content, training_types,
         sleep_duration, sleep_quality, sleep_start, sleep_end,
         morning_energy, midday_energy, evening_energy, avg_energy,
         calories, carbs, protein, fat, fiber, training_duration, training_rpe,
         training_load, recovery_score, fatigue_accumulation, readiness_score,
         stress_level, doms, recovery_feel, recovery_activities, notes)
        VALUES 
        (%s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s)
        ON DUPLICATE KEY UPDATE
        weight = VALUES(weight),
        body_fat = VALUES(body_fat),
        muscle_mass = VALUES(muscle_mass),
        water_content = VALUES(water_content),
        training_types = VALUES(training_types),
        sleep_duration = VALUES(sleep_duration),
        sleep_quality = VALUES(sleep_quality),
        sleep_start = VALUES(sleep_start),
        sleep_end = VALUES(sleep_end),
        morning_energy = VALUES(morning_energy),
        midday_energy = VALUES(midday_energy),
        evening_energy = VALUES(evening_energy),
        avg_energy = VALUES(avg_energy),
        calories = VALUES(calories),
        carbs = VALUES(carbs),
        protein = VALUES(protein),
        fat = VALUES(fat),
        fiber = VALUES(fiber),
        training_duration = VALUES(training_duration),
        training_rpe = VALUES(training_rpe),
        training_load = VALUES(training_load),
        recovery_score = VALUES(recovery_score),
        fatigue_accumulation = VALUES(fatigue_accumulation),
        readiness_score = VALUES(readiness_score),
        stress_level = VALUES(stress_level),
        doms = VALUES(doms),
        recovery_feel = VALUES(recovery_feel),
        recovery_activities = VALUES(recovery_activities),
        notes = VALUES(notes),
        updated_at = CURRENT_TIMESTAMP
        """
        
        # 将训练类型和恢复活动列表转换为JSON字符串
        training_types_json = json.dumps(log.training.training_types) if log.training.training_types else '[]'
        recovery_activities_json = json.dumps(log.stress_recovery.recovery_activities) if log.stress_recovery.recovery_activities else '[]'
        
        values = (
            log.user_id,
            log.sleep.date,
            log.body.weight,
            log.body.body_fat,
            log.body.muscle_mass,
            log.body.water_content,
            training_types_json,
            log.sleep.sleep_duration,
            log.sleep.sleep_quality,
            log.sleep.sleep_start,
            log.sleep.sleep_end,
            log.energy.morning_energy,
            log.energy.midday_energy,
            log.energy.evening_energy,
            round(avg_energy, 1),
            log.nutrition.calories,
            log.nutrition.carbs,
            log.nutrition.protein,
            log.nutrition.fat,
            log.nutrition.fiber,
            log.training.duration,
            log.training.rpe,
            training_load,
            recovery_score,
            fatigue_accumulation,
            readiness_score,
            log.stress_recovery.stress_level,
            log.stress_recovery.doms,
            log.stress_recovery.recovery_feel,
            recovery_activities_json,
            log.notes
        )
        
        cursor.execute(upsert_query, values)
        
        # 保存训练动作详情 - 先删除旧的，再插入新的
        # 无论是否有新数据，都删除旧的训练动作记录
        delete_query = "DELETE FROM training_exercises WHERE user_id = %s AND date = %s"
        cursor.execute(delete_query, (log.user_id, log.training.date))
        
        if log.training.exercises:
            for exercise in log.training.exercises:
                exercise_query = """
                INSERT INTO training_exercises 
                (user_id, date, exercise_name, sets, reps, weight, rpe, training_load)
                VALUES (%s, %s, %s, %s, %s, %s, %s, %s)
                """
                cursor.execute(exercise_query, (
                    log.user_id,
                    log.training.date,
                    exercise.name,
                    exercise.sets,
                    exercise.reps,
                    exercise.weight,
                    exercise.rpe,
                    training_load
                ))
        
        conn.commit()
        cursor.close()
        conn.close()
        
        return {
            "status": "success",
            "message": "每日记录已保存",
            "calculated_values": {
                "training_load": training_load,
                "recovery_score": recovery_score,
                "fatigue_accumulation": fatigue_accumulation,
                "readiness_score": readiness_score
            }
        }
        
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@app.get("/daily-log/{user_id}/{date}")
async def get_daily_log_by_date(user_id: int, date: str):
    """获取特定日期的完整每日记录"""
    try:
        conn = get_db()
        if not conn:
            raise HTTPException(status_code=500, detail="数据库连接失败")
        
        cursor = conn.cursor(dictionary=True)
        
        # 查询主表 daily_metrics
        query = "SELECT * FROM daily_metrics WHERE user_id = %s AND date = %s"
        cursor.execute(query, (user_id, date))
        main_record = cursor.fetchone()
        
        if not main_record:
            # 如果没有记录，返回空
            cursor.close()
            conn.close()
            return {
                "status": "success",
                "data": None,
                "message": "未找到该日期的记录"
            }
        
        # 查询训练动作详情
        exercise_query = """
        SELECT exercise_name as name, sets, reps, weight, rpe
        FROM training_exercises
        WHERE user_id = %s AND date = %s
        ORDER BY id
        """
        cursor.execute(exercise_query, (user_id, date))
        exercises = cursor.fetchall()
        
        # 解析 JSON 字段
        import json
        training_types = json.loads(main_record.get('training_types', '[]')) if main_record.get('training_types') else []
        recovery_activities = json.loads(main_record.get('recovery_activities', '[]')) if main_record.get('recovery_activities') else []
        
        # 构建响应数据结构
        result = {
            "user_id": user_id,
            "sleep": {
                "date": main_record['date'].strftime('%Y-%m-%d') if hasattr(main_record['date'], 'strftime') else main_record['date'],
                "sleep_start": main_record.get('sleep_start'),
                "sleep_end": main_record.get('sleep_end'),
                "sleep_duration": main_record.get('sleep_duration'),
                "sleep_quality": main_record.get('sleep_quality')
            },
            "energy": {
                "date": main_record['date'].strftime('%Y-%m-%d') if hasattr(main_record['date'], 'strftime') else main_record['date'],
                "morning_energy": main_record.get('morning_energy'),
                "midday_energy": main_record.get('midday_energy'),
                "evening_energy": main_record.get('evening_energy')
            },
            "body": {
                "date": main_record['date'].strftime('%Y-%m-%d') if hasattr(main_record['date'], 'strftime') else main_record['date'],
                "weight": main_record.get('weight'),
                "body_fat": main_record.get('body_fat'),
                "muscle_mass": main_record.get('muscle_mass'),
                "water_content": main_record.get('water_content')
            },
            "nutrition": {
                "date": main_record['date'].strftime('%Y-%m-%d') if hasattr(main_record['date'], 'strftime') else main_record['date'],
                "calories": main_record.get('calories'),
                "carbs": main_record.get('carbs'),
                "protein": main_record.get('protein'),
                "fat": main_record.get('fat'),
                "fiber": main_record.get('fiber')
            },
            "training": {
                "date": main_record['date'].strftime('%Y-%m-%d') if hasattr(main_record['date'], 'strftime') else main_record['date'],
                "training_types": training_types,
                "duration": main_record.get('training_duration') or 0,  # 训练时长（分钟）
                "rpe": main_record.get('training_rpe') or 7,  # RPE（自觉劳累程度）
                "exercises": exercises
            },
            "stress_recovery": {
                "date": main_record['date'].strftime('%Y-%m-%d') if hasattr(main_record['date'], 'strftime') else main_record['date'],
                "stress_level": main_record.get('stress_level'),
                "doms": main_record.get('doms'),
                "recovery_feel": main_record.get('recovery_feel'),
                "recovery_activities": recovery_activities
            },
            "notes": main_record.get('notes', ''),
            "calculated_values": {
                "training_load": main_record.get('training_load'),
                "recovery_score": main_record.get('recovery_score'),
                "fatigue_accumulation": main_record.get('fatigue_accumulation'),
                "readiness_score": main_record.get('readiness_score')
            }
        }
        
        cursor.close()
        conn.close()
        
        return {
            "status": "success",
            "data": result,
            "message": "数据加载成功"
        }
        
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@app.get("/daily-log/{user_id}")
async def get_daily_logs(user_id: int, start_date: str = None, end_date: str = None):
    """获取每日记录"""
    try:
        conn = get_db()
        if not conn:
            raise HTTPException(status_code=500, detail="数据库连接失败")
        
        cursor = conn.cursor(dictionary=True)
        
        query = "SELECT * FROM daily_metrics WHERE user_id = %s"
        params = [user_id]
        
        if start_date:
            query += " AND date >= %s"
            params.append(start_date)
        if end_date:
            query += " AND date <= %s"
            params.append(end_date)
        
        query += " ORDER BY date DESC"
        
        cursor.execute(query, params)
        results = cursor.fetchall()
        
        cursor.close()
        conn.close()
        
        return {"status": "success", "data": results}
        
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@app.get("/analysis/trends/{user_id}")
async def get_trends(user_id: int, days: int = 14):
    """获取趋势分析数据"""
    try:
        conn = get_db()
        if not conn:
            raise HTTPException(status_code=500, detail="数据库连接失败")
        
        cursor = conn.cursor(dictionary=True)
        
        query = """
        SELECT date, weight, avg_energy, recovery_score, readiness_score, 
               training_load, sleep_duration, sleep_quality
        FROM daily_metrics 
        WHERE user_id = %s 
        ORDER BY date DESC 
        LIMIT %s
        """
        
        cursor.execute(query, (user_id, days))
        results = cursor.fetchall()
        
        cursor.close()
        conn.close()
        
        return {"status": "success", "data": results}
        
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@app.get("/insights/{user_id}")
async def get_insights(user_id: int):
    """获取AI洞察分析"""
    try:
        conn = get_db()
        if not conn:
            raise HTTPException(status_code=500, detail="数据库连接失败")
        
        cursor = conn.cursor(dictionary=True)
        
        # 获取最近30天数据
        query = """
        SELECT 
            AVG(avg_energy) as avg_energy,
            AVG(sleep_duration) as avg_sleep,
            AVG(sleep_quality) as avg_sleep_quality,
            AVG(recovery_score) as avg_recovery,
            AVG(weight) as avg_weight,
            AVG(calories) as avg_calories,
            AVG(carbS) as avg_carbs,
            AVG(protein) as avg_protein,
            AVG(training_load) as avg_training_load,
            AVG(stress_level) as avg_stress
        FROM daily_metrics 
        WHERE user_id = %s AND date >= DATE_SUB(CURDATE(), INTERVAL 30 DAY)
        """
        
        cursor.execute(query, (user_id,))
        result = cursor.fetchone()
        
        # 生成洞察
        insights = []
        
        if result['avg_sleep'] and result['avg_sleep'] > 7:
            insights.append({
                "type": "positive",
                "title": "睡眠充足",
                "description": f"您过去30天的平均睡眠时间为{result['avg_sleep']:.1f}小时，这对恢复很有帮助。"
            })
        
        if result['avg_energy'] and result['avg_energy'] < 6:
            insights.append({
                "type": "warning",
                "title": "能量水平待提升",
                "description": "建议增加碳水化合物摄入，确保充足睡眠。"
            })
        
        if result['avg_stress'] and result['avg_stress'] > 6:
            insights.append({
                "type": "warning",
                "title": "压力水平较高",
                "description": "高压力会影响恢复，建议尝试冥想或户外活动。"
            })
        
        cursor.close()
        conn.close()
        
        return {"status": "success", "insights": insights, "stats": result}
        
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@app.get("/dashboard/{user_id}")
async def get_dashboard_data(user_id: int, days: int = 7):
    """获取仪表板数据"""
    try:
        conn = get_db()
        if not conn:
            raise HTTPException(status_code=500, detail="数据库连接失败")
        
        cursor = conn.cursor(dictionary=True)
        
        # 获取最近的每日记录
        recent_data_query = """
        SELECT 
            date, weight, avg_energy, sleep_duration, sleep_quality,
            recovery_score, readiness_score, training_load, fatigue_accumulation
        FROM daily_metrics 
        WHERE user_id = %s 
        ORDER BY date DESC 
        LIMIT %s
        """
        cursor.execute(recent_data_query, (user_id, days))
        recent_data = cursor.fetchall()
        
        # 获取关键指标的平均值和趋势
        summary_query = """
        SELECT 
            AVG(weight) as avg_weight,
            AVG(avg_energy) as avg_energy,
            AVG(sleep_duration) as avg_sleep_hours,
            AVG(sleep_quality) as avg_sleep_quality,
            AVG(recovery_score) as avg_recovery,
            AVG(readiness_score) as avg_readiness,
            AVG(training_load) as avg_training_load,
            MAX(recovery_score) as best_recovery,
            MAX(readiness_score) as best_readiness,
            AVG(fatigue_accumulation) as avg_fatigue
        FROM daily_metrics 
        WHERE user_id = %s 
        AND date >= DATE_SUB(CURDATE(), INTERVAL %s DAY)
        """
        cursor.execute(summary_query, (user_id, days))
        summary = cursor.fetchone()
        
        # 计算趋势（与之前周期对比）
        trend_query = """
        SELECT 
            AVG(recovery_score) as prev_recovery,
            AVG(readiness_score) as prev_readiness,
            AVG(avg_energy) as prev_energy
        FROM daily_metrics 
        WHERE user_id = %s 
        AND date >= DATE_SUB(CURDATE(), INTERVAL %s * 2 DAY)
        AND date < DATE_SUB(CURDATE(), INTERVAL %s DAY)
        """
        cursor.execute(trend_query, (user_id, days, days))
        prev_summary = cursor.fetchone()
        
        # 计算百分比变化
        summary['recovery_change'] = 0
        summary['readiness_change'] = 0
        if prev_summary and prev_summary['prev_recovery']:
            summary['recovery_change'] = round(
                ((summary['avg_recovery'] or 0) - (prev_summary['prev_recovery'] or 0)) / (prev_summary['prev_recovery'] or 1) * 100, 
                1
            )
        
        cursor.close()
        conn.close()
        
        return {
            "status": "success",
            "summary": summary,
            "recent_data": recent_data,
            "period_days": days
        }
        
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@app.get("/analysis/energy/{user_id}")
async def get_energy_analysis(user_id: int, days: int = 30):
    """获取能量水平分析"""
    try:
        conn = get_db()
        if not conn:
            raise HTTPException(status_code=500, detail="数据库连接失败")
        
        cursor = conn.cursor(dictionary=True)
        
        query = """
        SELECT 
            date, 
            morning_energy, 
            midday_energy, 
            evening_energy,
            avg_energy,
            sleep_duration,
            sleep_quality,
            recovery_score,
            training_load
        FROM daily_metrics 
        WHERE user_id = %s 
        ORDER BY date DESC 
        LIMIT %s
        """
        cursor.execute(query, (user_id, days))
        results = cursor.fetchall()
        
        cursor.close()
        conn.close()
        
        return {"status": "success", "data": results, "analysis_type": "energy"}
        
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@app.get("/analysis/sleep/{user_id}")
async def get_sleep_analysis(user_id: int, days: int = 30):
    """获取睡眠分析"""
    try:
        conn = get_db()
        if not conn:
            raise HTTPException(status_code=500, detail="数据库连接失败")
        
        cursor = conn.cursor(dictionary=True)
        
        query = """
        SELECT 
            date, 
            sleep_duration, 
            sleep_quality,
            sleep_start,
            sleep_end,
            avg_energy,
            recovery_score,
            stress_level
        FROM daily_metrics 
        WHERE user_id = %s 
        ORDER BY date DESC 
        LIMIT %s
        """
        cursor.execute(query, (user_id, days))
        results = cursor.fetchall()
        
        cursor.close()
        conn.close()
        
        return {"status": "success", "data": results, "analysis_type": "sleep"}
        
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@app.get("/analysis/training/{user_id}")
async def get_training_analysis(user_id: int, days: int = 30):
    """获取训练分析"""
    try:
        conn = get_db()
        if not conn:
            raise HTTPException(status_code=500, detail="数据库连接失败")
        
        cursor = conn.cursor(dictionary=True)
        
        # 获取主表数据
        query = """
        SELECT 
            dm.date,
            dm.training_load,
            dm.training_types,
            dm.duration,
            dm.rpe,
            dm.recovery_score,
            dm.readiness_score,
            (SELECT COUNT(*) FROM training_exercises te 
             WHERE te.user_id = dm.user_id AND te.date = dm.date) as exercise_count
        FROM daily_metrics dm
        WHERE dm.user_id = %s 
        ORDER BY dm.date DESC 
        LIMIT %s
        """
        cursor.execute(query, (user_id, days))
        results = cursor.fetchall()
        
        # 解析JSON字段
        import json
        for item in results:
            if item.get('training_types'):
                item['training_types'] = json.loads(item['training_types'])
        
        cursor.close()
        conn.close()
        
        return {"status": "success", "data": results, "analysis_type": "training"}
        
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@app.get("/analysis/nutrition/{user_id}")
async def get_nutrition_analysis(user_id: int, days: int = 30):
    """获取营养分析"""
    try:
        conn = get_db()
        if not conn:
            raise HTTPException(status_code=500, detail="数据库连接失败")
        
        cursor = conn.cursor(dictionary=True)
        
        query = """
        SELECT 
            date, 
            calories,
            carbs,
            protein,
            fat,
            fiber,
            weight,
            avg_energy,
            training_load
        FROM daily_metrics 
        WHERE user_id = %s 
        ORDER BY date DESC 
        LIMIT %s
        """
        cursor.execute(query, (user_id, days))
        results = cursor.fetchall()
        
        # 计算营养素比例
        for item in results:
            if item['calories'] and item['calories'] > 0:
                item['carbs_percent'] = round(item['carbs'] * 4 / item['calories'] * 100, 1) if item['carbs'] else 0
                item['protein_percent'] = round(item['protein'] * 4 / item['calories'] * 100, 1) if item['protein'] else 0
                item['fat_percent'] = round(item['fat'] * 9 / item['calories'] * 100, 1) if item['fat'] else 0
        
        cursor.close()
        conn.close()
        
        return {"status": "success", "data": results, "analysis_type": "nutrition"}
        
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@app.get("/analysis/stress/{user_id}")
async def get_stress_analysis(user_id: int, days: int = 30):
    """获取压力分析"""
    try:
        conn = get_db()
        if not conn:
            raise HTTPException(status_code=500, detail="数据库连接失败")
        
        cursor = conn.cursor(dictionary=True)
        
        query = """
        SELECT 
            date, 
            stress_level,
            doms,
            recovery_feel,
            recovery_activities,
            sleep_quality,
            avg_energy,
            training_load
        FROM daily_metrics 
        WHERE user_id = %s 
        ORDER BY date DESC 
        LIMIT %s
        """
        cursor.execute(query, (user_id, days))
        results = cursor.fetchall()
        
        # 解析JSON字段
        import json
        for item in results:
            if item.get('recovery_activities'):
                item['recovery_activities'] = json.loads(item['recovery_activities'])
        
        cursor.close()
        conn.close()
        
        return {"status": "success", "data": results, "analysis_type": "stress"}
        
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@app.get("/analysis/energy/{user_id}")
async def get_energy_analysis(user_id: int, days: int = 30):
    """获取能量趋势分析"""
    try:
        conn = get_db()
        if not conn:
            raise HTTPException(status_code=500, detail="数据库连接失败")
        
        cursor = conn.cursor(dictionary=True)
        
        # 获取指定天数的能量数据
        query = """
        SELECT 
            date, 
            avg_energy
        FROM daily_metrics 
        WHERE user_id = %s 
        ORDER BY date DESC 
        LIMIT %s
        """
        cursor.execute(query, (user_id, days))
        results = cursor.fetchall()
        
        cursor.close()
        conn.close()
        
        return {"status": "success", "data": results, "analysis_type": "energy"}
        
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@app.get("/analysis/sleep-energy/{user_id}")
async def get_sleep_energy_analysis(user_id: int, days: int = 30):
    """获取睡眠与能量关联分析"""
    try:
        conn = get_db()
        if not conn:
            raise HTTPException(status_code=500, detail="数据库连接失败")
        
        cursor = conn.cursor(dictionary=True)
        
        # 获取指定天数的睡眠和能量数据
        query = """
        SELECT 
            date, 
            sleep_duration,
            avg_energy
        FROM daily_metrics 
        WHERE user_id = %s 
        AND sleep_duration IS NOT NULL
        AND avg_energy IS NOT NULL
        ORDER BY date DESC 
        LIMIT %s
        """
        cursor.execute(query, (user_id, days))
        results = cursor.fetchall()
        
        cursor.close()
        conn.close()
        
        return {"status": "success", "data": results, "analysis_type": "sleep_energy"}
        
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@app.get("/analytics/summary/{user_id}")
async def get_analytics_summary(user_id: int, days: int = 14):
    """获取分析看板汇总数据"""
    try:
        conn = get_db()
        if not conn:
            raise HTTPException(status_code=500, detail="数据库连接失败")
        
        cursor = conn.cursor(dictionary=True)
        
        # 获取指定天数的汇总数据
        query = """
        SELECT 
            COUNT(CASE WHEN training_load > 0 THEN 1 END) as training_days,
            SUM(CASE WHEN training_load > 0 THEN 1 ELSE 0 END) as total_training,
            SUM(training_load) as total_training_load,
            ROUND(AVG(sleep_duration), 1) as avg_sleep_duration,
            AVG(avg_energy) as avg_energy,
            MIN(weight) as min_weight,
            MAX(weight) as max_weight,
            COUNT(sleep_duration) as sleep_records,
            COUNT(training_load) as training_records,
            MIN(date) as start_date,
            MAX(date) as end_date
        FROM daily_metrics 
        WHERE user_id = %s 
        AND date >= DATE_SUB(CURDATE(), INTERVAL %s DAY)
        AND date <= CURDATE()
        """
        cursor.execute(query, (user_id, days))
        summary = cursor.fetchone()
        
        # 获取详细的指标对比数据（本周vs上周）
        comparison_query = """
        SELECT 
            AVG(avg_energy) as current_avg_energy,
            (SELECT AVG(avg_energy) FROM daily_metrics 
             WHERE user_id = %s AND date >= DATE_SUB(CURDATE(), INTERVAL %s * 2 DAY) 
             AND date < DATE_SUB(CURDATE(), INTERVAL %s DAY)) as previous_avg_energy,
            
            AVG(sleep_duration) as current_avg_sleep,
            (SELECT AVG(sleep_duration) FROM daily_metrics 
             WHERE user_id = %s AND date >= DATE_SUB(CURDATE(), INTERVAL %s * 2 DAY) 
             AND date < DATE_SUB(CURDATE(), INTERVAL %s DAY)) as previous_avg_sleep,
            
            COUNT(CASE WHEN training_load > 0 THEN 1 END) as current_training_freq,
            (SELECT COUNT(CASE WHEN training_load > 0 THEN 1 END) FROM daily_metrics 
             WHERE user_id = %s AND date >= DATE_SUB(CURDATE(), INTERVAL %s * 2 DAY) 
             AND date < DATE_SUB(CURDATE(), INTERVAL %s DAY)) as previous_training_freq,
            
            AVG(training_load) as current_avg_load,
            (SELECT AVG(training_load) FROM daily_metrics 
             WHERE user_id = %s AND date >= DATE_SUB(CURDATE(), INTERVAL %s * 2 DAY) 
             AND date < DATE_SUB(CURDATE(), INTERVAL %s DAY)) as previous_avg_load,
            
            AVG(avg_energy) as current_avg_protein,
            (SELECT AVG(avg_energy) FROM daily_metrics 
             WHERE user_id = %s AND date >= DATE_SUB(CURDATE(), INTERVAL %s * 2 DAY) 
             AND date < DATE_SUB(CURDATE(), INTERVAL %s DAY)) as previous_avg_protein,
            
            AVG(fatigue_accumulation) as current_avg_stress,
            (SELECT AVG(fatigue_accumulation) FROM daily_metrics 
             WHERE user_id = %s AND date >= DATE_SUB(CURDATE(), INTERVAL %s * 2 DAY) 
             AND date < DATE_SUB(CURDATE(), INTERVAL %s DAY)) as previous_avg_stress
        FROM daily_metrics 
        WHERE user_id = %s 
        AND date >= DATE_SUB(CURDATE(), INTERVAL %s DAY)
        AND date <= CURDATE()
        """
        cursor.execute(comparison_query, (user_id, days, days, user_id, days, days, user_id, days, days, 
                                          user_id, days, days, user_id, days, days, user_id, days, days, user_id, days))
        comparison = cursor.fetchone()
        
        cursor.close()
        conn.close()
        
        # 计算变化百分比
        if comparison:
            try:
                comparison['energy_change_pct'] = float((comparison['current_avg_energy'] / comparison['previous_avg_energy'] - 1) * 100) if comparison['previous_avg_energy'] and comparison['current_avg_energy'] else 0
            except (TypeError, ZeroDivisionError):
                comparison['energy_change_pct'] = 0
            try:
                comparison['sleep_change_pct'] = float((comparison['current_avg_sleep'] / comparison['previous_avg_sleep'] - 1) * 100) if comparison['previous_avg_sleep'] and comparison['current_avg_sleep'] else 0
            except (TypeError, ZeroDivisionError):
                comparison['sleep_change_pct'] = 0
            try:
                comparison['training_freq_change_pct'] = float((comparison['current_training_freq'] / comparison['previous_training_freq'] - 1) * 100) if comparison['previous_training_freq'] and comparison['current_training_freq'] else 0
            except (TypeError, ZeroDivisionError):
                comparison['training_freq_change_pct'] = 0
            try:
                comparison['load_change_pct'] = float((comparison['current_avg_load'] / comparison['previous_avg_load'] - 1) * 100) if comparison['previous_avg_load'] and comparison['current_avg_load'] else 0
            except (TypeError, ZeroDivisionError):
                comparison['load_change_pct'] = 0
            try:
                comparison['protein_change_pct'] = float((comparison['current_avg_protein'] / comparison['previous_avg_protein'] - 1) * 100) if comparison['previous_avg_protein'] and comparison['current_avg_protein'] else 0
            except (TypeError, ZeroDivisionError):
                comparison['protein_change_pct'] = 0
            try:
                comparison['stress_change_pct'] = float((comparison['previous_avg_stress'] / comparison['current_avg_stress'] - 1) * 100) if comparison['current_avg_stress'] and comparison['previous_avg_stress'] else 0
            except (TypeError, ZeroDivisionError):
                comparison['stress_change_pct'] = 0
        
        return {
            "status": "success", 
            "data": {
                "summary": summary,
                "comparison": comparison,
                "date_range": f"{summary.get('start_date')} - {summary.get('end_date')}" if summary else ""
            },
            "analysis_type": "analytics_summary"
        }
        
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@app.get("/analytics/charts/{user_id}")
async def get_analytics_charts(user_id: int, days: int = 14):
    """获取分析看板图表数据"""
    try:
        conn = get_db()
        if not conn:
            raise HTTPException(status_code=500, detail="数据库连接失败")
        
        cursor = conn.cursor(dictionary=True)
        
        # 周训练负荷数据（每日训练负荷）
        weekly_load_query = """
        SELECT 
            DATE(date) as date,
            DAYOFWEEK(date) as day_of_week,
            training_load
        FROM daily_metrics 
        WHERE user_id = %s 
        AND date >= DATE_SUB(CURDATE(), INTERVAL %s DAY)
        AND date <= CURDATE()
        ORDER BY date
        """
        cursor.execute(weekly_load_query, (user_id, days))
        weekly_load_data = cursor.fetchall()
        
        # 身体成分数据（体重、肌肉量、体脂）
        body_comp_query = """
        SELECT 
            DATE(date) as date,
            weight,
            muscle_mass,
            body_fat
        FROM daily_metrics 
        WHERE user_id = %s 
        AND date >= DATE_SUB(CURDATE(), INTERVAL %s DAY)
        AND date <= CURDATE()
        AND weight IS NOT NULL
        ORDER BY date
        """
        cursor.execute(body_comp_query, (user_id, days))
        body_comp_data = cursor.fetchall()
        
        # 能量分布数据（高、中、低能量天数）
        energy_dist_query = """
        SELECT 
            COUNT(CASE WHEN avg_energy >= 8 THEN 1 END) as high_energy,
            COUNT(CASE WHEN avg_energy >= 5 AND avg_energy < 8 THEN 1 END) as medium_energy,
            COUNT(CASE WHEN avg_energy < 5 THEN 1 END) as low_energy
        FROM daily_metrics 
        WHERE user_id = %s 
        AND date >= DATE_SUB(CURDATE(), INTERVAL %s DAY)
        AND date <= CURDATE()
        AND avg_energy IS NOT NULL
        """
        cursor.execute(energy_dist_query, (user_id, days))
        energy_dist_data = cursor.fetchone()
        
        # 睡眠质量趋势数据
        sleep_trend_query = """
        SELECT 
            DATE(date) as date,
            sleep_duration,
            avg_energy as sleep_quality
        FROM daily_metrics 
        WHERE user_id = %s 
        AND date >= DATE_SUB(CURDATE(), INTERVAL %s DAY)
        AND date <= CURDATE()
        AND sleep_duration IS NOT NULL
        ORDER BY date
        """
        cursor.execute(sleep_trend_query, (user_id, days))
        sleep_trend_data = cursor.fetchall()
        
        cursor.close()
        conn.close()
        
        return {
            "status": "success", 
            "data": {
                "weekly_load": weekly_load_data,
                "body_composition": body_comp_data,
                "energy_distribution": energy_dist_data,
                "sleep_trend": sleep_trend_data
            },
            "analysis_type": "analytics_charts"
        }
        
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@app.get("/analysis/training-fatigue/{user_id}")
async def get_training_fatigue_analysis(user_id: int, days: int = 30):
    """获取训练负荷与疲劳分析"""
    try:
        conn = get_db()
        if not conn:
            raise HTTPException(status_code=500, detail="数据库连接失败")
        
        cursor = conn.cursor(dictionary=True)
        
        # 获取指定天数的训练负荷和疲劳数据
        query = """
        SELECT 
            date, 
            training_load,
            fatigue_accumulation
        FROM daily_metrics 
        WHERE user_id = %s 
        AND training_load IS NOT NULL
        AND fatigue_accumulation IS NOT NULL
        ORDER BY date DESC 
        LIMIT %s
        """
        cursor.execute(query, (user_id, days))
        results = cursor.fetchall()
        
        cursor.close()
        conn.close()
        
        return {"status": "success", "data": results, "analysis_type": "training_fatigue"}
        
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@app.get("/analysis/weight/{user_id}")
async def get_weight_analysis(user_id: int, days: int = 90):
    """获取体重分析"""
    try:
        conn = get_db()
        if not conn:
            raise HTTPException(status_code=500, detail="数据库连接失败")
        
        cursor = conn.cursor(dictionary=True)
        
        # 获取指定天数的体重数据
        query = """
        SELECT 
            date, 
            weight,
            body_fat,
            muscle_mass,
            water_content,
            calories,
            training_load,
            avg_energy
        FROM daily_metrics 
        WHERE user_id = %s 
        ORDER BY date DESC 
        LIMIT %s
        """
        cursor.execute(query, (user_id, days))
        results = cursor.fetchall()
        
        # 获取当天的最新体重数据
        today_query = """
        SELECT 
            date, 
            weight,
            body_fat,
            muscle_mass,
            water_content
        FROM daily_metrics 
        WHERE user_id = %s 
        ORDER BY date DESC 
        LIMIT 1
        """
        cursor.execute(today_query, (user_id,))
        today_data = cursor.fetchone()
        
        # 获取最近7天的体重数据，计算7日变化（最大体重-最小体重）
        seven_days_query = """
        SELECT 
            weight
        FROM daily_metrics 
        WHERE user_id = %s 
        AND date >= DATE_SUB(CURDATE(), INTERVAL 7 DAY)
        ORDER BY date DESC
        """
        cursor.execute(seven_days_query, (user_id,))
        seven_days_results = cursor.fetchall()
        
        # 计算7日变化（最大体重-最小体重）
        weekly_change = 0
        if len(seven_days_results) >= 2:
            weights = [item['weight'] for item in seven_days_results if item['weight']]
            if len(weights) >= 2:
                max_weight = max(weights)
                min_weight = min(weights)
                weekly_change = max_weight - min_weight
        
        cursor.close()
        conn.close()
        
        # 构建返回数据，包含统计信息
        response_data = {
            "status": "success", 
            "data": results, 
            "analysis_type": "weight",
            "stats": {
                "current_weight": today_data.get('weight') if today_data else None,
                "weekly_change": weekly_change
            }
        }
        
        # 计算总体变化（如果有多条数据）
        if len(results) > 0:
            first_weight = results[-1].get('weight')
            latest_weight = results[0].get('weight')
            if first_weight and latest_weight:
                weight_change = latest_weight - first_weight
                results[0]['total_change'] = weight_change
                response_data['stats']['total_change'] = weight_change
        
        return response_data
        
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=8000)