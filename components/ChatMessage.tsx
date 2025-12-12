import React from 'react';
import ReactMarkdown from 'react-markdown';
import { Message, GroundingChunk } from '../types';
import { User, Bot, Globe, MapPin, ExternalLink } from 'lucide-react';

interface ChatMessageProps {
  message: Message;
}

const ChatMessage: React.FC<ChatMessageProps> = ({ message }) => {
  const isUser = message.role === 'user';

  return (
    <div className={`flex w-full mb-6 ${isUser ? 'justify-end' : 'justify-start'}`}>
      <div className={`flex max-w-[90%] md:max-w-[80%] ${isUser ? 'flex-row-reverse' : 'flex-row'}`}>
        {/* Avatar */}
        <div className={`flex-shrink-0 h-8 w-8 rounded-full flex items-center justify-center mt-1 ${
          isUser ? 'bg-blue-600 ml-3' : 'bg-emerald-600 mr-3'
        }`}>
          {isUser ? <User size={16} className="text-white" /> : <Bot size={16} className="text-white" />}
        </div>

        {/* Bubble */}
        <div className={`flex flex-col ${isUser ? 'items-end' : 'items-start'}`}>
          <div className={`px-5 py-3 rounded-2xl shadow-sm ${
            isUser 
              ? 'bg-blue-600 text-white rounded-tr-none' 
              : 'bg-white text-gray-800 border border-gray-100 rounded-tl-none'
          }`}>
            {message.isLoading ? (
              <div className="flex space-x-2 py-2">
                <div className="w-2 h-2 bg-current rounded-full animate-bounce" style={{ animationDelay: '0ms' }} />
                <div className="w-2 h-2 bg-current rounded-full animate-bounce" style={{ animationDelay: '150ms' }} />
                <div className="w-2 h-2 bg-current rounded-full animate-bounce" style={{ animationDelay: '300ms' }} />
              </div>
            ) : (
              <div className={`markdown-body text-sm leading-relaxed ${isUser ? 'text-white' : 'text-gray-800'}`}>
                <ReactMarkdown
                   components={{
                    ul: ({node, ...props}) => <ul className="list-disc pl-4 my-2" {...props} />,
                    ol: ({node, ...props}) => <ol className="list-decimal pl-4 my-2" {...props} />,
                    li: ({node, ...props}) => <li className="mb-1" {...props} />,
                    p: ({node, ...props}) => <p className="mb-2 last:mb-0" {...props} />,
                    strong: ({node, ...props}) => <strong className="font-semibold" {...props} />,
                    a: ({node, ...props}) => <a className="underline hover:text-blue-200" target="_blank" rel="noopener noreferrer" {...props} />,
                   }}
                >
                  {message.text}
                </ReactMarkdown>
              </div>
            )}
          </div>

          {/* Sources Section */}
          {!isUser && !message.isLoading && message.groundingChunks && message.groundingChunks.length > 0 && (
            <div className="mt-3 w-full max-w-full">
              <p className="text-xs font-semibold text-gray-500 uppercase tracking-wider mb-2 ml-1">Sources</p>
              <div className="flex flex-wrap gap-2">
                {message.groundingChunks.map((chunk, idx) => {
                  if (chunk.web) {
                    return (
                      <a 
                        key={idx}
                        href={chunk.web.uri}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="flex items-center space-x-2 bg-white border border-gray-200 rounded-lg px-3 py-2 text-xs text-gray-700 hover:bg-gray-50 hover:border-blue-300 transition-colors shadow-sm max-w-full truncate"
                      >
                        <Globe size={12} className="text-blue-500 flex-shrink-0" />
                        <span className="truncate max-w-[150px]">{chunk.web.title}</span>
                        <ExternalLink size={10} className="text-gray-400 flex-shrink-0" />
                      </a>
                    );
                  }
                  if (chunk.maps) {
                    return (
                      <a 
                        key={idx}
                        href={chunk.maps.uri}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="flex items-center space-x-2 bg-white border border-gray-200 rounded-lg px-3 py-2 text-xs text-gray-700 hover:bg-gray-50 hover:border-green-300 transition-colors shadow-sm max-w-full truncate"
                      >
                        <MapPin size={12} className="text-green-500 flex-shrink-0" />
                        <span className="truncate max-w-[150px]">{chunk.maps.title}</span>
                        <ExternalLink size={10} className="text-gray-400 flex-shrink-0" />
                      </a>
                    );
                  }
                  return null;
                })}
              </div>
            </div>
          )}
          
          <div className="text-[10px] text-gray-400 mt-1 mx-1">
             {new Date(message.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
          </div>
        </div>
      </div>
    </div>
  );
};

export default ChatMessage;
