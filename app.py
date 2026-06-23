from flask import Flask, render_template, request, jsonify, session
import pandas as pd
import pickle
from sklearn.preprocessing import LabelEncoder
import numpy as np
import os

app = Flask(__name__)
app.secret_key = 'your_secret_key_here' 


model = None
label_encoders = {}
df_original = None

def load_resources():
    """Load model, data and create encoders"""
    global model, label_encoders, df_original
    
    try:
        
        with open('random_forest_model.pkl', 'rb') as file:
            model = pickle.load(file)
        print("✅ Model loaded successfully!")
        
        df_original = pd.read_csv("recomdata.csv")
        print("✅ Dataset loaded successfully!")
        
        categorical_columns = ['interests', 'category', 'preferred_difficulty', 
                             'past_experience', 'preferred_language', 'recommended_course']
        
        for col in categorical_columns:
            if col in df_original.columns:
                le = LabelEncoder()
                le.fit(df_original[col])
                label_encoders[col] = le
        
        print("✅ Label encoders created successfully!")
        
    except Exception as e:
        print(f"❌ Error loading resources: {e}")

def preprocess_input(user_data):
    """Preprocess user input for prediction"""
    
    features = []
    feature_columns = ['interests', 'category', 'preferred_difficulty', 
                      'past_experience', 'preferred_language']
    
    for feature in feature_columns:
        if feature in label_encoders:
            le = label_encoders[feature]
            try:
                encoded_value = le.transform([user_data[feature]])[0]
                features.append(encoded_value)
            except ValueError:
               
                features.append(0)
                print(f"⚠️  {user_data[feature]} not found in {feature} classes")
        else:
            features.append(0)
    
    return np.array([features])

def get_unique_values():
    """Get unique values for dropdowns"""
    if df_original is not None:
        return {
            'interests': sorted(df_original['interests'].unique()),
            'categories': sorted(df_original['category'].unique()),
            'difficulties': sorted(df_original['preferred_difficulty'].unique()),
            'experiences': sorted(df_original['past_experience'].unique()),
            'languages': sorted(df_original['preferred_language'].unique())
        }
    return {}

load_resources()

@app.route('/')
def home():
    unique_values = get_unique_values()
    return render_template('index.html', **unique_values)

@app.route('/form')
def form():
    unique_values = get_unique_values()
    return render_template('index.html', **unique_values)

@app.route('/predict', methods=['POST'])
def predict():
    try:
        user_data = {
            'interests': request.form['interests'],
            'category': request.form['category'],
            'preferred_difficulty': request.form['preferred_difficulty'],
            'past_experience': request.form['past_experience'],
            'preferred_language': request.form['preferred_language']
        }
        
       
        session['user_input'] = user_data
        
        processed_input = preprocess_input(user_data)
        prediction_encoded = model.predict(processed_input)[0]
        
        if 'recommended_course' in label_encoders:
            recommended_course = label_encoders['recommended_course'].inverse_transform([prediction_encoded])[0]
        else:
            recommended_course = f"Course_{prediction_encoded}"
        
        try:
            probabilities = model.predict_proba(processed_input)[0]
            confidence = round(max(probabilities) * 100, 2)
        except:
            confidence = "N/A"
        
        session['recommendation'] = recommended_course
        session['confidence'] = confidence
        
        return render_template('result.html', 
                             recommendation=recommended_course,
                             confidence=confidence,
                             user_input=user_data)
    
    except Exception as e:
        unique_values = get_unique_values()
        return render_template('index.html', 
                             error=f"Prediction error: {str(e)}",
                             **unique_values)

@app.route('/api/recommend', methods=['POST'])
def api_recommend():
    """API endpoint for JSON responses"""
    try:
        data = request.get_json()
        
        if not data:
            return jsonify({'error': 'No data provided'}), 400
        
        user_data = {
            'interests': data.get('interests', ''),
            'category': data.get('category', ''),
            'preferred_difficulty': data.get('preferred_difficulty', ''),
            'past_experience': data.get('past_experience', ''),
            'preferred_language': data.get('preferred_language', '')
        }
        
        for key, value in user_data.items():
            if not value:
                return jsonify({'error': f'{key} is required'}), 400
        
        processed_input = preprocess_input(user_data)
        prediction_encoded = model.predict(processed_input)[0]
        
        if 'recommended_course' in label_encoders:
            recommended_course = label_encoders['recommended_course'].inverse_transform([prediction_encoded])[0]
        else:
            recommended_course = f"Course_{prediction_encoded}"
        
        try:
            probabilities = model.predict_proba(processed_input)[0]
            confidence = round(max(probabilities) * 100, 2)
        except:
            confidence = "N/A"
        
        return jsonify({
            'success': True,
            'recommended_course': recommended_course,
            'confidence': confidence,
            'user_input': user_data
        })
    
    except Exception as e:
        return jsonify({'success': False, 'error': str(e)}), 500

@app.route('/api/categories')
def api_categories():
    """API endpoint to get all available categories"""
    unique_values = get_unique_values()
    return jsonify(unique_values)

@app.route('/about')
def about():
    return render_template('index.html', show_about=True)

@app.route('/api/dashboard-stats')
def dashboard_stats():
    """API endpoint for dashboard statistics"""
    try:
        if df_original is None:
            return jsonify({'error': 'Data not loaded'}), 500
        
        total_recommendations = len(df_original)
        unique_interests = df_original['interests'].nunique()
        categories_count = df_original['category'].nunique()
        languages_count = df_original['preferred_language'].nunique()
        
        # Calculate average difficulty level
        difficulty_order = {'beginner': 1, 'intermediate': 2, 'advanced': 3}
        difficulties = df_original['preferred_difficulty'].str.lower()
        avg_difficulty_num = difficulties.map(difficulty_order).mean()
        difficulty_levels = ['Beginner', 'Intermediate', 'Advanced']
        avg_difficulty = difficulty_levels[int(round(avg_difficulty_num - 1))]
        
        return jsonify({
            'total_recommendations': total_recommendations,
            'unique_interests': unique_interests,
            'categories': categories_count,
            'languages': languages_count,
            'avg_difficulty': avg_difficulty
        })
    except Exception as e:
        return jsonify({'error': str(e)}), 500

@app.route('/api/chart-data')
def chart_data():
    """API endpoint for chart data"""
    try:
        if df_original is None:
            return jsonify({'error': 'Data not loaded'}), 500
        
        # Category distribution
        category_dist = df_original['category'].value_counts().to_dict()
        
        # Difficulty distribution
        difficulty_dist = df_original['preferred_difficulty'].value_counts().to_dict()
        
        # Experience level distribution
        experience_dist = df_original['past_experience'].value_counts().to_dict()
        
        # Top recommendations
        top_courses = df_original['recommended_course'].value_counts().head(10).to_dict()
        
        return jsonify({
            'categories': category_dist,
            'difficulties': difficulty_dist,
            'experience_levels': experience_dist,
            'top_courses': top_courses
        })
    except Exception as e:
        return jsonify({'error': str(e)}), 500

@app.route('/api/recent-recommendations')
def recent_recommendations():
    """API endpoint for recent recommendations"""
    try:
        if df_original is None:
            return jsonify({'error': 'Data not loaded'}), 500
        
        # Get last 10 rows as recent recommendations
        recent = df_original.tail(10).copy()
        recent_list = recent.to_dict('records')
        
        return jsonify({'data': recent_list})
    except Exception as e:
        return jsonify({'error': str(e)}), 500

if __name__ == '__main__':
    app.run(debug=True, host='0.0.0.0', port=5000)