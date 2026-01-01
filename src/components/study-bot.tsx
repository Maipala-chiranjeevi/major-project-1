import { useState } from 'react';
import { Bot, X, MessageSquare, BookOpen } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from './ui/card';
import { Button } from './ui/button';

export default function StudyBot() {
  const [isOpen, setIsOpen] = useState(false);

  // You would implement the actual chat/API logic here
  const handleBotClick = () => {
    setIsOpen(!isOpen);
  };

  return (
    // Fixed position relative to the viewport
    <div className="fixed bottom-6 right-6 z-50">
      
      {/* Bot Chat Window */}
      {isOpen && (
        <Card className="w-80 h-96 shadow-2xl mb-4 transition-all duration-300 transform origin-bottom-right">
          <CardHeader className="flex flex-row items-center justify-between py-3 px-4 bg-blue-600 text-white rounded-t-lg">
            <CardTitle className="text-lg font-bold flex items-center">
              <BookOpen className="w-5 h-5 mr-2" /> Study Bot
            </CardTitle>
            <Button variant="ghost" size="icon" onClick={() => setIsOpen(false)} className="text-white hover:bg-blue-700">
              <X className="w-5 h-5" />
            </Button>
          </CardHeader>
          <CardContent className="p-4 h-[calc(100%-48px)] flex flex-col justify-between">
            <div className="overflow-y-auto space-y-3 flex-grow">
                {/* Mock Chat Content */}
                <div className="text-sm bg-gray-100 p-2 rounded-lg max-w-[80%]">
                    Hi! I'm your AI study assistant. Ask me to explain a concept from your topic!
                </div>
                <div className="text-sm bg-blue-500 text-white p-2 rounded-lg max-w-[80%] ml-auto">
                    What is the Forgetting Curve?
                </div>
                {/* End Mock Chat Content */}
            </div>
            <div className='mt-3'>
              <textarea 
                placeholder="Ask a question..." 
                className="w-full p-2 border rounded-lg resize-none text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                rows={2}
              />
              <Button size="sm" className="w-full mt-1 bg-blue-600 hover:bg-blue-700">
                Send
              </Button>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Floating Bot Button */}
      <Button 
        size="lg" 
        className="rounded-full w-14 h-14 shadow-xl bg-blue-600 hover:bg-blue-700 transition-transform hover:scale-105"
        onClick={handleBotClick}
      >
        {isOpen ? <X className="w-6 h-6" /> : <Bot className="w-6 h-6" />}
      </Button>
    </div>
  );
}
