from flask import Flask, request, jsonify

app = Flask(__name__)

# قاموس بسيط لخرائط التمارين والمجموعات العضلية المستهدفة (Muscle Groups Mapping)
MUSCLE_MAP = {
    'bench press': 'Chest', 'pushups': 'Chest', 'chest fly': 'Chest',
    'squats': 'Legs', 'leg press': 'Legs', 'lunges': 'Legs',
    'deadlift': 'Back', 'pullups': 'Back', 'lat pulldown': 'Back',
    'shoulder press': 'Shoulders', 'lateral raises': 'Shoulders',
    'bicep curls': 'Arms', 'tricep dips': 'Arms'
}

@app.route('/recommend', methods=['POST'])
def recommend_workout():
    try:
        data = request.get_json()
        if not data or 'readings' not in data:
            # توافقاً مع الاسم المستلم أو الهيكل الممرر
            history = data.get('workouts', []) if data else []
        else:
            history = data.get('readings', [])

        if not data or ('workouts' not in data and 'readings' not in data):
            return jsonify({"error": "Missing workout history dataset."}), 400

        history = data.get('workouts', [])

        # 1. تحليل العضلات الأكثر والأقل تدريباً
        muscle_counts = {'Chest': 0, 'Legs': 0, 'Back': 0, 'Shoulders': 0, 'Arms': 0}
        total_volume = 0
        
        for entry in history:
            name_lower = entry.get('name', '').lower()
            sets = int(entry.get('sets', 0))
            reps = int(entry.get('reps', 0))
            weight = float(entry.get('weight', 0))
            
            total_volume += (sets * reps * weight)
            
            # مطابقة العضلة
            for exercise, group in MUSCLE_MAP.items():
                if exercise in name_lower:
                    muscle_counts[group] += 1
                    break

        # العضلة الأقل تدريباً بافتراض البدء من الصفر
        least_trained = min(muscle_counts, key=muscle_counts.get)
        
        # 2. فحص التنوع (Variety Warning) لآخر 3 تمارين
        variety_warning = False
        if len(history) >= 3:
            last_3_names = [h.get('name', '').lower() for h in history[:3]]
            if len(set(last_3_names)) == 1:
                variety_warning = True

        # 3. صياغة التوصيات بناءً على العضلة الأقل تدريباً
        recommendations = []
        if least_trained == 'Chest':
            recommendations = [
                {"name": "Bench Press", "sets": 4, "reps": 10, "weight": 60},
                {"name": "Incline Dumbbell Fly", "sets": 3, "reps": 12, "weight": 16},
                {"name": "Pushups", "sets": 3, "reps": 15, "weight": 0}
            ]
        elif least_trained == 'Legs':
            recommendations = [
                {"name": "Barbell Squats", "sets": 4, "reps": 8, "weight": 80},
                {"name": "Leg Press", "sets": 3, "reps": 12, "weight": 120},
                {"name": "Dumbbell Lunges", "sets": 3, "reps": 10, "weight": 12}
            ]
        else:
            recommendations = [
                {"name": "Lat Pulldown", "sets": 4, "reps": 10, "weight": 50},
                {"name": "Barbell Bicep Curls", "sets": 3, "reps": 12, "weight": 30},
                {"name": "Shoulder Press", "sets": 3, "reps": 10, "weight": 20}
            ]

        reasoning = f"Based on your history, your '{least_trained}' routine needs focus. Volume optimization has been adjusted."
        
        return jsonify({
            "next_workout": recommendations,
            "reasoning": reasoning,
            "variety_warning": variety_warning
        }), 200

    except Exception as e:
        return jsonify({"error": str(e)}), 500

@app.route('/fatigue', methods=['POST'])
def check_fatigue():
    try:
        data = request.get_json()
        if not data or 'workouts' not in data:
            return jsonify({"error": "Missing historical data payload."}), 400
            
        history = data['workouts']
        
        # حساب نقاط الإجهاد (Fatigue Score) بناءً على عدد التمارين المسجلة
        workout_count = len(history)
        
        # معادلة خطية بسيطة (Linear Formula) للاحتساب المفرد
        fatigue_score = min(workout_count * 8, 100)
        
        if fatigue_score <= 33:
            label = "Fresh"
            recommendation = "You are recovering perfectly! Ready for high-intensity training sessions."
        elif fatigue_score <= 66:
            label = "Moderate"
            recommendation = "Moderate cumulative stress detected. Keep a balanced diet and stay hydrated."
        else:
            label = "Fatigued"
            recommendation = "High fatigue indicators! Consider taking a deload day or ensuring 8 hours of sleep."

        return jsonify({
            "fatigue_score": fatigue_score,
            "label": label,
            "rest_recommendation": recommendation
        }), 200

    except Exception as e:
        return jsonify({"error": str(e)}), 500

if __name__ == '__main__':
    app.run(host='0.0.0.0', port=5000, debug=True)