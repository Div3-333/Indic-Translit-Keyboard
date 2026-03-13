import React, { useState, useEffect, useRef } from 'react';
import { MessageCircle, Target, TrendingUp, BookOpen, Settings, Send, Plus, X, BarChart3 } from 'lucide-react';

const LanguageTutor = () => {
  const [selectedLanguage, setSelectedLanguage] = useState('Sanskrit');
  const [messages, setMessages] = useState([]);
  const [currentMessage, setCurrentMessage] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [activeTab, setActiveTab] = useState('chat');
  const [userInput, setUserInput] = useState('');
  const [feedback, setFeedback] = useState([]);
  const [learningGoals, setLearningGoals] = useState([]);
  const [progress, setProgress] = useState({
    vocabularyGrowth: 0,
    grammarImprovement: 0,
    conversationDuration: 0,
    sessionsCompleted: 0
  });
  const [proficiencyLevel, setProficiencyLevel] = useState('Beginner');
  const [learningJournal, setLearningJournal] = useState([]);
  const [showGoalInput, setShowGoalInput] = useState(false);
  const [newGoal, setNewGoal] = useState('');
  const [lessonMode, setLessonMode] = useState(false);
  const messagesEndRef = useRef(null);

  const languages = [
    'Sanskrit',
    'Vedic - Rigveda',
    'Vedic - Samaveda', 
    'Vedic - Yajurveda',
    'Vedic - Atharvaveda',
    'Old Tamil',
    'Latin',
    'Ancient Greek',
    'Hebrew',
    'Arabic'
  ];

  const proficiencyLevels = ['Beginner', 'Intermediate', 'Advanced', 'Expert'];

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  useEffect(() => {
    // Initialize with welcome message and basic goals
    if (messages.length === 0) {
      initializeTutor();
    }
  }, [selectedLanguage]);

  const initializeTutor = async () => {
    const welcomeMessage = {
      role: 'assistant',
      content: `Welcome! I'm your ${selectedLanguage} tutor. Let's start our learning journey together. Feel free to ask questions or just start a conversation!`,
      timestamp: new Date()
    };
    
    setMessages([welcomeMessage]);
    
    // Set initial learning goals based on language
    const initialGoals = generateInitialGoals(selectedLanguage);
    setLearningGoals(initialGoals);
    
    // Reset progress for new language
    setProgress({
      vocabularyGrowth: 0,
      grammarImprovement: 0,
      conversationDuration: 0,
      sessionsCompleted: 0
    });
  };

  const generateInitialGoals = (language) => {
    const goalsByLanguage = {
      'Sanskrit': [
        'Learn basic Devanagari script recognition',
        'Master common Sanskrit greetings',
        'Understand noun declensions (vibhakti)'
      ],
      'Vedic - Rigveda': [
        'Understand Rigvedic meter patterns',
        'Learn common Rigvedic vocabulary',
        'Practice ancient pronunciation rules'
      ],
      'Old Tamil': [
        'Master classical Tamil script',
        'Learn Sangam period vocabulary',
        'Understand ancient grammatical structures'
      ]
    };
    
    return goalsByLanguage[language] || [
      'Build basic vocabulary',
      'Practice fundamental grammar',
      'Develop conversation skills'
    ];
  };

  const analyzeMessage = async (message, language) => {
    try {
      const analysisPrompt = `
        Analyze this ${language} language learning message from a student: "${message}"
        
        Provide analysis in the following JSON format:
        {
          "grammarFeedback": "Brief grammar assessment",
          "vocabularyFeedback": "Vocabulary usage notes", 
          "syntaxFeedback": "Syntax observations",
          "proficiencyIndicators": ["beginner", "intermediate", "advanced", "expert"],
          "suggestedCorrections": "Gentle corrections if needed",
          "encouragement": "Positive reinforcement"
        }
        
        Be encouraging and constructive. Focus on what they did well.
      `;

      const response = await fetch("https://api.anthropic.com/v1/messages", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          model: "claude-sonnet-4-20250514",
          max_tokens: 1000,
          messages: [{ role: "user", content: analysisPrompt }]
        })
      });

      const data = await response.json();
      let responseText = data.content[0].text;
      responseText = responseText.replace(/```json\s?/g, "").replace(/```\s?/g, "").trim();
      
      const analysis = JSON.parse(responseText);
      return analysis;
    } catch (error) {
      console.error("Error analyzing message:", error);
      return {
        grammarFeedback: "Message received!",
        vocabularyFeedback: "Good vocabulary usage",
        syntaxFeedback: "Keep practicing!",
        encouragement: "You're doing great!"
      };
    }
  };

  const generateTutorResponse = async (conversation, language, goals, proficiency) => {
    try {
      const conversationHistory = conversation.map(msg => 
        `${msg.role}: ${msg.content}`
      ).join('\n');

      const tutorPrompt = `
        You are an expert ${language} language tutor. You're having a conversation with a ${proficiency} level student.
        
        Their learning goals are: ${goals.join(', ')}
        
        Conversation history:
        ${conversationHistory}
        
        Respond naturally in ${language} (with English translation if needed for beginners).
        ${lessonMode ? 'Provide structured lesson content.' : 'Keep the conversation flowing naturally.'}
        Be encouraging, educational, and culturally authentic.
        
        Respond only with your tutor response, no formatting.
      `;

      const response = await fetch("https://api.anthropic.com/v1/messages", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          model: "claude-sonnet-4-20250514",
          max_tokens: 1000,
          messages: [{ role: "user", content: tutorPrompt }]
        })
      });

      const data = await response.json();
      return data.content[0].text;
    } catch (error) {
      console.error("Error generating tutor response:", error);
      return "I'm having trouble responding right now. Please try again!";
    }
  };

  const handleSendMessage = async () => {
    if (!userInput.trim()) return;

    const userMessage = {
      role: 'user',
      content: userInput,
      timestamp: new Date()
    };

    const newMessages = [...messages, userMessage];
    setMessages(newMessages);
    setIsLoading(true);

    try {
      // Analyze the user's message for feedback
      const analysis = await analyzeMessage(userInput, selectedLanguage);
      
      // Generate new feedback
      const newFeedback = [
        { type: 'grammar', message: analysis.grammarFeedback, timestamp: new Date() },
        { type: 'vocabulary', message: analysis.vocabularyFeedback, timestamp: new Date() },
        { type: 'encouragement', message: analysis.encouragement, timestamp: new Date() }
      ];
      
      setFeedback(prev => [...newFeedback, ...prev].slice(0, 10)); // Keep last 10 feedback items

      // Generate tutor response
      const tutorResponse = await generateTutorResponse(
        newMessages, 
        selectedLanguage, 
        learningGoals, 
        proficiencyLevel
      );

      const assistantMessage = {
        role: 'assistant',
        content: tutorResponse,
        timestamp: new Date()
      };

      setMessages([...newMessages, assistantMessage]);
      
      // Update progress
      setProgress(prev => ({
        ...prev,
        vocabularyGrowth: Math.min(100, prev.vocabularyGrowth + Math.random() * 5),
        grammarImprovement: Math.min(100, prev.grammarImprovement + Math.random() * 3),
        conversationDuration: prev.conversationDuration + 1
      }));

      // Add to learning journal
      const journalEntry = {
        date: new Date(),
        language: selectedLanguage,
        messagesExchanged: 2,
        topicsDiscussed: ['conversation practice'],
        keyLearnings: analysis.vocabularyFeedback
      };
      
      setLearningJournal(prev => [journalEntry, ...prev].slice(0, 20));

    } catch (error) {
      console.error("Error in conversation:", error);
      setMessages([...newMessages, {
        role: 'assistant',
        content: 'Sorry, I encountered an error. Please try again!',
        timestamp: new Date()
      }]);
    }

    setUserInput('');
    setIsLoading(false);
  };

  const addLearningGoal = () => {
    if (newGoal.trim()) {
      setLearningGoals([...learningGoals, newGoal.trim()]);
      setNewGoal('');
      setShowGoalInput(false);
    }
  };

  const removeGoal = (index) => {
    setLearningGoals(learningGoals.filter((_, i) => i !== index));
  };

  const renderChat = () => (
    <div className="flex-1 flex flex-col h-full">
      <div className="flex-1 overflow-y-auto p-4 space-y-4">
        {messages.map((message, index) => (
          <div key={index} className={`flex ${message.role === 'user' ? 'justify-end' : 'justify-start'}`}>
            <div className={`max-w-3xl p-3 rounded-lg ${
              message.role === 'user' 
                ? 'bg-blue-500 text-white' 
                : 'bg-gray-100 text-gray-800'
            }`}>
              <p className="text-sm">{message.content}</p>
              <span className="text-xs opacity-70">
                {message.timestamp.toLocaleTimeString()}
              </span>
            </div>
          </div>
        ))}
        {isLoading && (
          <div className="flex justify-start">
            <div className="bg-gray-100 p-3 rounded-lg">
              <div className="flex space-x-1">
                <div className="w-2 h-2 bg-gray-400 rounded-full animate-bounce"></div>
                <div className="w-2 h-2 bg-gray-400 rounded-full animate-bounce" style={{animationDelay: '0.1s'}}></div>
                <div className="w-2 h-2 bg-gray-400 rounded-full animate-bounce" style={{animationDelay: '0.2s'}}></div>
              </div>
            </div>
          </div>
        )}
        <div ref={messagesEndRef} />
      </div>
      
      <div className="border-t p-4">
        <div className="flex items-center space-x-2 mb-2">
          <button
            onClick={() => setLessonMode(!lessonMode)}
            className={`px-3 py-1 rounded-full text-sm ${
              lessonMode 
                ? 'bg-green-500 text-white' 
                : 'bg-gray-200 text-gray-700'
            }`}
          >
            {lessonMode ? 'Lesson Mode' : 'Chat Mode'}
          </button>
          <span className="text-xs text-gray-500">
            Proficiency: {proficiencyLevel}
          </span>
        </div>
        
        <div className="flex space-x-2">
          <input
            type="text"
            value={userInput}
            onChange={(e) => setUserInput(e.target.value)}
            onKeyPress={(e) => e.key === 'Enter' && handleSendMessage()}
            placeholder={`Type your message in ${selectedLanguage}...`}
            className="flex-1 px-3 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
            disabled={isLoading}
          />
          <button
            onClick={handleSendMessage}
            disabled={isLoading || !userInput.trim()}
            className="px-4 py-2 bg-blue-500 text-white rounded-lg hover:bg-blue-600 disabled:opacity-50 disabled:cursor-not-allowed flex items-center"
          >
            <Send size={16} />
          </button>
        </div>
      </div>
    </div>
  );

  const renderFeedback = () => (
    <div className="space-y-4">
      <h3 className="text-lg font-semibold">Learning Feedback</h3>
      <div className="space-y-3">
        {feedback.map((item, index) => (
          <div key={index} className={`p-3 rounded-lg border-l-4 ${
            item.type === 'grammar' ? 'border-blue-500 bg-blue-50' :
            item.type === 'vocabulary' ? 'border-green-500 bg-green-50' :
            'border-yellow-500 bg-yellow-50'
          }`}>
            <div className="flex justify-between items-start">
              <div>
                <span className={`text-xs font-medium uppercase tracking-wide ${
                  item.type === 'grammar' ? 'text-blue-600' :
                  item.type === 'vocabulary' ? 'text-green-600' :
                  'text-yellow-600'
                }`}>
                  {item.type}
                </span>
                <p className="text-sm mt-1">{item.message}</p>
              </div>
              <span className="text-xs text-gray-400">
                {item.timestamp.toLocaleTimeString()}
              </span>
            </div>
          </div>
        ))}
        {feedback.length === 0 && (
          <p className="text-gray-500 text-center py-8">
            Start a conversation to receive personalized feedback!
          </p>
        )}
      </div>
    </div>
  );

  const renderGoals = () => (
    <div className="space-y-4">
      <div className="flex justify-between items-center">
        <h3 className="text-lg font-semibold">Learning Goals</h3>
        <button
          onClick={() => setShowGoalInput(true)}
          className="text-blue-500 hover:text-blue-600"
        >
          <Plus size={20} />
        </button>
      </div>
      
      {showGoalInput && (
        <div className="flex space-x-2 mb-4">
          <input
            type="text"
            value={newGoal}
            onChange={(e) => setNewGoal(e.target.value)}
            placeholder="Add a new learning goal..."
            className="flex-1 px-3 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
          />
          <button
            onClick={addLearningGoal}
            className="px-3 py-2 bg-green-500 text-white rounded-lg hover:bg-green-600"
          >
            Add
          </button>
          <button
            onClick={() => {
              setShowGoalInput(false);
              setNewGoal('');
            }}
            className="px-3 py-2 bg-gray-500 text-white rounded-lg hover:bg-gray-600"
          >
            <X size={16} />
          </button>
        </div>
      )}
      
      <div className="space-y-3">
        {learningGoals.map((goal, index) => (
          <div key={index} className="flex justify-between items-center p-3 bg-gray-50 rounded-lg">
            <span className="text-sm">{goal}</span>
            <button
              onClick={() => removeGoal(index)}
              className="text-red-500 hover:text-red-600"
            >
              <X size={16} />
            </button>
          </div>
        ))}
      </div>
    </div>
  );

  const renderProgress = () => (
    <div className="space-y-6">
      <h3 className="text-lg font-semibold">Learning Progress</h3>
      
      <div className="space-y-4">
        <div>
          <div className="flex justify-between items-center mb-2">
            <span className="text-sm font-medium">Vocabulary Growth</span>
            <span className="text-sm text-gray-500">{Math.round(progress.vocabularyGrowth)}%</span>
          </div>
          <div className="w-full bg-gray-200 rounded-full h-2">
            <div 
              className="bg-blue-500 h-2 rounded-full transition-all duration-500"
              style={{ width: `${progress.vocabularyGrowth}%` }}
            ></div>
          </div>
        </div>
        
        <div>
          <div className="flex justify-between items-center mb-2">
            <span className="text-sm font-medium">Grammar Improvement</span>
            <span className="text-sm text-gray-500">{Math.round(progress.grammarImprovement)}%</span>
          </div>
          <div className="w-full bg-gray-200 rounded-full h-2">
            <div 
              className="bg-green-500 h-2 rounded-full transition-all duration-500"
              style={{ width: `${progress.grammarImprovement}%` }}
            ></div>
          </div>
        </div>
        
        <div className="grid grid-cols-2 gap-4 pt-4">
          <div className="text-center p-3 bg-blue-50 rounded-lg">
            <div className="text-2xl font-bold text-blue-600">{progress.conversationDuration}</div>
            <div className="text-xs text-gray-600">Messages Sent</div>
          </div>
          <div className="text-center p-3 bg-green-50 rounded-lg">
            <div className="text-2xl font-bold text-green-600">{progress.sessionsCompleted}</div>
            <div className="text-xs text-gray-600">Sessions</div>
          </div>
        </div>
      </div>
      
      <div>
        <h4 className="text-md font-medium mb-3">Learning Journal</h4>
        <div className="space-y-2 max-h-60 overflow-y-auto">
          {learningJournal.map((entry, index) => (
            <div key={index} className="p-3 bg-gray-50 rounded-lg">
              <div className="flex justify-between items-start mb-1">
                <span className="text-sm font-medium">{entry.language}</span>
                <span className="text-xs text-gray-500">
                  {entry.date.toLocaleDateString()}
                </span>
              </div>
              <p className="text-xs text-gray-600">{entry.keyLearnings}</p>
            </div>
          ))}
          {learningJournal.length === 0 && (
            <p className="text-gray-500 text-center py-4 text-sm">
              Your learning sessions will appear here
            </p>
          )}
        </div>
      </div>
    </div>
  );

  return (
    <div className="max-w-7xl mx-auto h-screen flex flex-col bg-white">
      {/* Header */}
      <div className="border-b p-4 bg-gray-50">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between space-y-3 sm:space-y-0">
          <div className="flex items-center space-x-4">
            <BookOpen className="text-blue-500" size={24} />
            <h1 className="text-xl font-bold">Language Learning Tutor</h1>
          </div>
          
          <div className="flex items-center space-x-4">
            <select
              value={selectedLanguage}
              onChange={(e) => setSelectedLanguage(e.target.value)}
              className="px-3 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
            >
              {languages.map(lang => (
                <option key={lang} value={lang}>{lang}</option>
              ))}
            </select>
            
            <select
              value={proficiencyLevel}
              onChange={(e) => setProficiencyLevel(e.target.value)}
              className="px-3 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
            >
              {proficiencyLevels.map(level => (
                <option key={level} value={level}>{level}</option>
              ))}
            </select>
          </div>
        </div>
      </div>

      {/* Main Content */}
      <div className="flex-1 flex overflow-hidden">
        {/* Chat Area */}
        <div className="flex-1 flex flex-col">
          <div className="border-b">
            <nav className="flex space-x-8 px-4">
              <button
                onClick={() => setActiveTab('chat')}
                className={`py-3 px-1 border-b-2 font-medium text-sm ${
                  activeTab === 'chat'
                    ? 'border-blue-500 text-blue-600'
                    : 'border-transparent text-gray-500 hover:text-gray-700'
                }`}
              >
                <MessageCircle size={16} className="inline mr-2" />
                Chat
              </button>
            </nav>
          </div>
          {renderChat()}
        </div>

        {/* Sidebar */}
        <div className="w-80 border-l bg-gray-50 flex flex-col">
          <div className="border-b bg-white">
            <nav className="flex">
              <button
                onClick={() => setActiveTab('feedback')}
                className={`flex-1 py-3 px-3 text-xs font-medium ${
                  activeTab === 'feedback'
                    ? 'bg-blue-50 text-blue-600 border-b-2 border-blue-500'
                    : 'text-gray-500 hover:text-gray-700'
                }`}
              >
                <MessageCircle size={14} className="inline mr-1" />
                Feedback
              </button>
              <button
                onClick={() => setActiveTab('goals')}
                className={`flex-1 py-3 px-3 text-xs font-medium ${
                  activeTab === 'goals'
                    ? 'bg-blue-50 text-blue-600 border-b-2 border-blue-500'
                    : 'text-gray-500 hover:text-gray-700'
                }`}
              >
                <Target size={14} className="inline mr-1" />
                Goals
              </button>
              <button
                onClick={() => setActiveTab('progress')}
                className={`flex-1 py-3 px-3 text-xs font-medium ${
                  activeTab === 'progress'
                    ? 'bg-blue-50 text-blue-600 border-b-2 border-blue-500'
                    : 'text-gray-500 hover:text-gray-700'
                }`}
              >
                <BarChart3 size={14} className="inline mr-1" />
                Progress
              </button>
            </nav>
          </div>
          
          <div className="flex-1 overflow-y-auto p-4">
            {activeTab === 'feedback' && renderFeedback()}
            {activeTab === 'goals' && renderGoals()}
            {activeTab === 'progress' && renderProgress()}
          </div>
        </div>
      </div>
    </div>
  );
};

export default LanguageTutor;