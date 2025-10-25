

import React, { useState, useRef, useEffect } from 'react';
import { streamAgriAdvice } from '../services/geminiService';
import { ChatMessage, User } from '../types';

export const AgriAdvisor: React.FC<{ user: User }> = ({ user }) => {
    const [messages, setMessages] = useState<ChatMessage[]>([]);
    const [input, setInput] = useState('');
    const [isLoading, setIsLoading] = useState(false);
    const messagesEndRef = useRef<HTMLDivElement>(null);

    const getInitials = (name: string) => name.charAt(0).toUpperCase();

    const scrollToBottom = () => {
        messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    };

    useEffect(() => {
        scrollToBottom();
    }, [messages]);
    
    const handleSendMessage = async () => {
        if (!input.trim()) return;

        const userMessage: ChatMessage = { sender: 'user', text: input };
        setMessages(prev => [...prev, userMessage]);
        setInput('');
        setIsLoading(true);

        const aiMessage: ChatMessage = { sender: 'ai', text: '' };
        setMessages(prev => [...prev, aiMessage]);
        
        try {
            const stream = await streamAgriAdvice(input);
            for await (const chunk of stream) {
                const chunkText = chunk.text;
                setMessages(prev => {
                    const lastMessage = prev[prev.length - 1];
                    if (lastMessage && lastMessage.sender === 'ai') {
                        const updatedMessage = { ...lastMessage, text: lastMessage.text + chunkText };
                        return [...prev.slice(0, -1), updatedMessage];
                    }
                    return prev;
                });
            }
        } catch (error) {
            const errorMessage = error instanceof Error ? error.message : "Sorry, I couldn't get a response.";
            setMessages(prev => {
                const lastMessage = prev[prev.length - 1];
                if (lastMessage && lastMessage.sender === 'ai') {
                    const updatedMessage = { ...lastMessage, text: errorMessage };
                    return [...prev.slice(0, -1), updatedMessage];
                }
                return prev;
            });
        } finally {
            setIsLoading(false);
        }
    };

    return (
        <div className="flex flex-col h-full bg-white dark:bg-gray-800 rounded-xl shadow-md overflow-hidden">
            <div className="p-4 border-b dark:border-gray-700">
                <h2 className="text-xl font-semibold">AI Agri-Advisor</h2>
                <p className="text-sm text-gray-500 dark:text-gray-400">Ask me anything about farming!</p>
            </div>
            <div className="flex-1 p-6 overflow-y-auto space-y-4">
                {messages.length === 0 && (
                     <div className="text-center text-gray-500 dark:text-gray-400">
                        <p>Welcome! Ask a question to get started.</p>
                        <p className="text-xs mt-2">e.g., "What is the best fertilizer for wheat?" or "How to control pests on tomato plants?"</p>
                    </div>
                )}
                {messages.map((msg, index) => (
                    <div key={index} className={`flex items-start gap-3 ${msg.sender === 'user' ? 'justify-end' : ''}`}>
                        {msg.sender === 'ai' && (
                            <div className="w-8 h-8 rounded-full bg-primary flex items-center justify-center flex-shrink-0 text-white font-bold">
                                A
                            </div>
                        )}
                        <div className={`max-w-md p-3 rounded-lg ${msg.sender === 'user' ? 'bg-primary text-white' : 'bg-gray-200 dark:bg-gray-700 text-gray-800 dark:text-gray-200'}`}>
                           <p className="text-sm whitespace-pre-wrap">{msg.text}</p>
                        </div>
                         {msg.sender === 'user' && (
                            <div className="w-8 h-8 rounded-full bg-gray-300 flex items-center justify-center flex-shrink-0 text-gray-600 font-bold">
                                {getInitials(user.username)}
                            </div>
                        )}
                    </div>
                ))}
                 {isLoading && messages[messages.length-1]?.sender === 'ai' && messages[messages.length-1]?.text === '' && (
                    <div className="flex items-start gap-3">
                         <div className="w-8 h-8 rounded-full bg-primary flex items-center justify-center flex-shrink-0 text-white font-bold">A</div>
                         <div className="max-w-md p-3 rounded-lg bg-gray-200 dark:bg-gray-700">
                             <div className="flex items-center space-x-1">
                                <div className="w-2 h-2 bg-gray-500 rounded-full animate-pulse"></div>
                                <div className="w-2 h-2 bg-gray-500 rounded-full animate-pulse delay-75"></div>
                                <div className="w-2 h-2 bg-gray-500 rounded-full animate-pulse delay-150"></div>
                            </div>
                         </div>
                    </div>
                 )}
                <div ref={messagesEndRef} />
            </div>
            <div className="p-4 border-t dark:border-gray-700">
                <div className="flex items-center space-x-2">
                    <input
                        type="text"
                        value={input}
                        onChange={(e) => setInput(e.target.value)}
                        onKeyPress={(e) => e.key === 'Enter' && !isLoading && handleSendMessage()}
                        placeholder="Type your question here..."
                        disabled={isLoading}
                        className="flex-1 p-2 border rounded-lg focus:ring-primary focus:border-primary dark:bg-gray-700 dark:border-gray-600"
                    />
                    <button onClick={handleSendMessage} disabled={isLoading} className="bg-primary hover:bg-primary-dark text-white p-2 rounded-lg transition-colors duration-200 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-primary disabled:opacity-50 disabled:cursor-not-allowed">
                        <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 19l9 2-9-18-9 18 9-2zm0 0v-8" />
                        </svg>
                    </button>
                </div>
            </div>
        </div>
    );
};