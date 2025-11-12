'use client'

import { useState, useEffect, useCallback } from 'react'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Progress } from '@/components/ui/progress'
import { CheckCircle, XCircle, Trophy, Clock, Brain, RotateCcw, Play } from 'lucide-react'

type Difficulty = 'easy' | 'medium' | 'hard'
type GameState = 'menu' | 'playing' | 'gameOver'

interface Question {
  num1: number
  num2: number
  operator: string
  answer: number
  isCorrect: boolean
}

export default function MathChallenge() {
  const [gameState, setGameState] = useState<GameState>('menu')
  const [difficulty, setDifficulty] = useState<Difficulty>('easy')
  const [score, setScore] = useState(0)
  const [bestScore, setBestScore] = useState(0)
  const [timeLeft, setTimeLeft] = useState(10)
  const [question, setQuestion] = useState<Question | null>(null)
  const [streak, setStreak] = useState(0)

  // Carrega o melhor score do localStorage
  useEffect(() => {
    const saved = localStorage.getItem('mathChallengeBestScore')
    if (saved) setBestScore(parseInt(saved))
  }, [])

  // Salva o melhor score
  useEffect(() => {
    if (score > bestScore) {
      setBestScore(score)
      localStorage.setItem('mathChallengeBestScore', score.toString())
    }
  }, [score, bestScore])

  // Gera uma nova questão baseada na dificuldade
  const generateQuestion = useCallback(() => {
    let num1: number, num2: number, operator: string, correctAnswer: number
    
    switch (difficulty) {
      case 'easy':
        num1 = Math.floor(Math.random() * 10) + 1
        num2 = Math.floor(Math.random() * 10) + 1
        operator = Math.random() > 0.5 ? '+' : '-'
        if (operator === '-' && num1 < num2) [num1, num2] = [num2, num1]
        break
      case 'medium':
        num1 = Math.floor(Math.random() * 20) + 1
        num2 = Math.floor(Math.random() * 20) + 1
        const ops = ['+', '-', '×']
        operator = ops[Math.floor(Math.random() * ops.length)]
        if (operator === '-' && num1 < num2) [num1, num2] = [num2, num1]
        break
      case 'hard':
        num1 = Math.floor(Math.random() * 50) + 1
        num2 = Math.floor(Math.random() * 50) + 1
        const hardOps = ['+', '-', '×', '÷']
        operator = hardOps[Math.floor(Math.random() * hardOps.length)]
        if (operator === '-' && num1 < num2) [num1, num2] = [num2, num1]
        if (operator === '÷') {
          num1 = num2 * (Math.floor(Math.random() * 10) + 1)
        }
        break
      default:
        num1 = 5
        num2 = 3
        operator = '+'
    }

    // Calcula a resposta correta
    switch (operator) {
      case '+': correctAnswer = num1 + num2; break
      case '-': correctAnswer = num1 - num2; break
      case '×': correctAnswer = num1 * num2; break
      case '÷': correctAnswer = num1 / num2; break
      default: correctAnswer = 0
    }

    // 70% das vezes mostra a resposta correta, 30% mostra incorreta
    const showCorrect = Math.random() > 0.3
    const displayAnswer = showCorrect ? correctAnswer : correctAnswer + (Math.random() > 0.5 ? 1 : -1) * (Math.floor(Math.random() * 5) + 1)

    setQuestion({
      num1,
      num2,
      operator,
      answer: displayAnswer,
      isCorrect: showCorrect
    })
  }, [difficulty])

  // Timer do jogo
  useEffect(() => {
    let interval: NodeJS.Timeout
    
    if (gameState === 'playing' && timeLeft > 0) {
      interval = setInterval(() => {
        setTimeLeft(prev => prev - 1)
      }, 1000)
    } else if (timeLeft === 0 && gameState === 'playing') {
      // Tempo esgotado
      playSound('error')
      setGameState('gameOver')
    }

    return () => clearInterval(interval)
  }, [gameState, timeLeft])

  // Inicia o jogo
  const startGame = (selectedDifficulty: Difficulty) => {
    setDifficulty(selectedDifficulty)
    setScore(0)
    setStreak(0)
    setTimeLeft(getDifficultyTime(selectedDifficulty))
    setGameState('playing')
    generateQuestion()
  }

  // Tempo inicial baseado na dificuldade
  const getDifficultyTime = (diff: Difficulty) => {
    switch (diff) {
      case 'easy': return 15
      case 'medium': return 12
      case 'hard': return 8
      default: return 10
    }
  }

  // Resposta do jogador
  const handleAnswer = (playerAnswer: boolean) => {
    if (!question) return

    const isCorrect = playerAnswer === question.isCorrect
    
    if (isCorrect) {
      playSound('success')
      const points = difficulty === 'easy' ? 10 : difficulty === 'medium' ? 20 : 30
      setScore(prev => prev + points + (streak * 5)) // Bonus por streak
      setStreak(prev => prev + 1)
      
      // Reduz o tempo a cada acerto (fica mais difícil)
      const newTime = Math.max(3, timeLeft - 0.5)
      setTimeLeft(newTime)
      
      // Gera nova questão
      generateQuestion()
    } else {
      playSound('error')
      setGameState('gameOver')
    }
  }

  // Sons do jogo (usando Web Audio API)
  const playSound = (type: 'success' | 'error') => {
    try {
      const audioContext = new (window.AudioContext || (window as any).webkitAudioContext)()
      const oscillator = audioContext.createOscillator()
      const gainNode = audioContext.createGain()
      
      oscillator.connect(gainNode)
      gainNode.connect(audioContext.destination)
      
      if (type === 'success') {
        oscillator.frequency.setValueAtTime(523.25, audioContext.currentTime) // C5
        oscillator.frequency.setValueAtTime(659.25, audioContext.currentTime + 0.1) // E5
      } else {
        oscillator.frequency.setValueAtTime(220, audioContext.currentTime) // A3
        oscillator.frequency.setValueAtTime(196, audioContext.currentTime + 0.2) // G3
      }
      
      gainNode.gain.setValueAtTime(0.3, audioContext.currentTime)
      gainNode.gain.exponentialRampToValueAtTime(0.01, audioContext.currentTime + 0.3)
      
      oscillator.start(audioContext.currentTime)
      oscillator.stop(audioContext.currentTime + 0.3)
    } catch (error) {
      // Fallback silencioso se Web Audio não funcionar
    }
  }

  // Reinicia o jogo
  const resetGame = () => {
    setGameState('menu')
    setScore(0)
    setStreak(0)
    setQuestion(null)
  }

  // Tela do menu
  if (gameState === 'menu') {
    return (
      <div className="min-h-screen bg-gradient-to-br from-purple-600 via-blue-600 to-cyan-500 flex items-center justify-center p-4">
        <Card className="w-full max-w-md mx-auto shadow-2xl border-0 bg-white/95 backdrop-blur-sm">
          <CardHeader className="text-center pb-6">
            <div className="flex justify-center mb-4">
              <div className="bg-gradient-to-r from-purple-500 to-cyan-500 p-4 rounded-full">
                <Brain className="w-12 h-12 text-white" />
              </div>
            </div>
            <CardTitle className="text-3xl font-bold bg-gradient-to-r from-purple-600 to-cyan-600 bg-clip-text text-transparent">
              Cálculo Rápido
            </CardTitle>
            <p className="text-gray-600 mt-2">Desafio de Matemática</p>
            
            {bestScore > 0 && (
              <div className="flex items-center justify-center gap-2 mt-4 bg-yellow-50 p-3 rounded-lg">
                <Trophy className="w-5 h-5 text-yellow-600" />
                <span className="text-yellow-800 font-semibold">Recorde: {bestScore} pontos</span>
              </div>
            )}
          </CardHeader>
          
          <CardContent className="space-y-4">
            <div className="text-center mb-6">
              <p className="text-gray-700 text-sm leading-relaxed">
                Resolva as contas antes do tempo acabar!<br/>
                Toque em <strong>Certo ✅</strong> ou <strong>Errado ❌</strong>
              </p>
            </div>
            
            <div className="space-y-3">
              <Button 
                onClick={() => startGame('easy')} 
                className="w-full h-14 text-lg bg-gradient-to-r from-green-500 to-emerald-500 hover:from-green-600 hover:to-emerald-600 text-white shadow-lg transform hover:scale-105 transition-all duration-200"
              >
                <Play className="w-5 h-5 mr-2" />
                Fácil (15s)
              </Button>
              
              <Button 
                onClick={() => startGame('medium')} 
                className="w-full h-14 text-lg bg-gradient-to-r from-orange-500 to-red-500 hover:from-orange-600 hover:to-red-600 text-white shadow-lg transform hover:scale-105 transition-all duration-200"
              >
                <Play className="w-5 h-5 mr-2" />
                Médio (12s)
              </Button>
              
              <Button 
                onClick={() => startGame('hard')} 
                className="w-full h-14 text-lg bg-gradient-to-r from-red-600 to-purple-600 hover:from-red-700 hover:to-purple-700 text-white shadow-lg transform hover:scale-105 transition-all duration-200"
              >
                <Play className="w-5 h-5 mr-2" />
                Difícil (8s)
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>
    )
  }

  // Tela do jogo
  if (gameState === 'playing' && question) {
    const timeProgress = (timeLeft / getDifficultyTime(difficulty)) * 100
    
    return (
      <div className="min-h-screen bg-gradient-to-br from-purple-600 via-blue-600 to-cyan-500 flex items-center justify-center p-4">
        <Card className="w-full max-w-lg mx-auto shadow-2xl border-0 bg-white/95 backdrop-blur-sm">
          <CardHeader className="pb-4">
            <div className="flex justify-between items-center mb-4">
              <Badge variant="secondary" className="text-lg px-4 py-2">
                {score} pontos
              </Badge>
              <Badge variant="outline" className="text-lg px-4 py-2">
                {streak > 0 && `🔥 ${streak}`}
              </Badge>
            </div>
            
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <Clock className="w-5 h-5 text-gray-600" />
                <span className={`font-bold text-lg ${timeLeft <= 3 ? 'text-red-500 animate-pulse' : 'text-gray-700'}`}>
                  {timeLeft}s
                </span>
              </div>
              <Progress 
                value={timeProgress} 
                className={`h-3 ${timeLeft <= 3 ? '[&>div]:bg-red-500' : '[&>div]:bg-gradient-to-r [&>div]:from-green-500 [&>div]:to-blue-500'}`}
              />
            </div>
          </CardHeader>
          
          <CardContent className="text-center space-y-8">
            <div className="bg-gradient-to-r from-gray-50 to-gray-100 p-8 rounded-2xl">
              <div className="text-5xl font-bold text-gray-800 mb-4">
                {question.num1} {question.operator} {question.num2} = {question.answer}
              </div>
              <p className="text-gray-600 text-lg">Esta conta está correta?</p>
            </div>
            
            <div className="grid grid-cols-2 gap-4">
              <Button 
                onClick={() => handleAnswer(true)}
                className="h-20 text-2xl bg-gradient-to-r from-green-500 to-emerald-500 hover:from-green-600 hover:to-emerald-600 text-white shadow-lg transform hover:scale-105 transition-all duration-200"
              >
                <CheckCircle className="w-8 h-8 mr-3" />
                Certo
              </Button>
              
              <Button 
                onClick={() => handleAnswer(false)}
                className="h-20 text-2xl bg-gradient-to-r from-red-500 to-pink-500 hover:from-red-600 hover:to-pink-600 text-white shadow-lg transform hover:scale-105 transition-all duration-200"
              >
                <XCircle className="w-8 h-8 mr-3" />
                Errado
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>
    )
  }

  // Tela de game over
  return (
    <div className="min-h-screen bg-gradient-to-br from-purple-600 via-blue-600 to-cyan-500 flex items-center justify-center p-4">
      <Card className="w-full max-w-md mx-auto shadow-2xl border-0 bg-white/95 backdrop-blur-sm">
        <CardHeader className="text-center pb-6">
          <div className="flex justify-center mb-4">
            <div className="bg-gradient-to-r from-red-500 to-pink-500 p-4 rounded-full">
              <XCircle className="w-12 h-12 text-white" />
            </div>
          </div>
          <CardTitle className="text-3xl font-bold text-gray-800">Fim de Jogo!</CardTitle>
        </CardHeader>
        
        <CardContent className="text-center space-y-6">
          <div className="space-y-4">
            <div className="bg-gradient-to-r from-blue-50 to-purple-50 p-6 rounded-xl">
              <p className="text-gray-600 mb-2">Sua pontuação:</p>
              <p className="text-4xl font-bold text-gray-800">{score}</p>
            </div>
            
            {score === bestScore && score > 0 && (
              <div className="bg-gradient-to-r from-yellow-50 to-orange-50 p-4 rounded-xl border-2 border-yellow-200">
                <div className="flex items-center justify-center gap-2">
                  <Trophy className="w-6 h-6 text-yellow-600" />
                  <span className="text-yellow-800 font-bold">Novo Recorde!</span>
                </div>
              </div>
            )}
            
            <div className="bg-gray-50 p-4 rounded-xl">
              <div className="flex items-center justify-center gap-2">
                <Trophy className="w-5 h-5 text-gray-600" />
                <span className="text-gray-700">Melhor: {bestScore} pontos</span>
              </div>
            </div>
          </div>
          
          <Button 
            onClick={resetGame}
            className="w-full h-14 text-lg bg-gradient-to-r from-purple-500 to-cyan-500 hover:from-purple-600 hover:to-cyan-600 text-white shadow-lg transform hover:scale-105 transition-all duration-200"
          >
            <RotateCcw className="w-5 h-5 mr-2" />
            Jogar Novamente
          </Button>
        </CardContent>
      </Card>
    </div>
  )
}