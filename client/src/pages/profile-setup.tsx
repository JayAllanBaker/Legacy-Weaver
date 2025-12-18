import { useState } from "react";
import { Link, useLocation } from "wouter";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { BookOpen, User, Calendar, MapPin, Users, Heart, ArrowRight, Save, Loader2, Camera, X } from "lucide-react";
import { api } from "@/lib/api";
import { useToast } from "@/hooks/use-toast";

export default function ProfileSetup() {
  const [, setLocation] = useLocation();
  const [isLoading, setIsLoading] = useState(false);
  const [step, setStep] = useState(1);
  const { toast } = useToast();
  
  const [profileData, setProfileData] = useState({
    firstName: "",
    lastName: "",
    nickname: "",
    dateOfBirth: "",
    placeOfBirth: "",
    spouseName: "",
    anniversary: "",
    children: [] as Array<{ name: string; birthDate?: string }>,
    writingGoal: "",
    focusTopics: "",
    tone: "",
  });

  const [currentChild, setCurrentChild] = useState({ name: "", birthDate: "" });

  const addChild = () => {
    if (currentChild.name.trim()) {
      setProfileData({
        ...profileData,
        children: [...profileData.children, { 
          name: currentChild.name, 
          birthDate: currentChild.birthDate || undefined 
        }]
      });
      setCurrentChild({ name: "", birthDate: "" });
    }
  };

  const removeChild = (index: number) => {
    setProfileData({
      ...profileData,
      children: profileData.children.filter((_, i) => i !== index)
    });
  };

  const handleSave = async () => {
    if (step < 3) {
      setStep(step + 1);
      return;
    }

    setIsLoading(true);

    const result = await api.createProfile(profileData);
    
    if (result.error) {
      toast({
        title: "Failed to save profile",
        description: result.error,
        variant: "destructive",
      });
      setIsLoading(false);
    } else {
      toast({
        title: "Profile saved!",
        description: "Welcome to Legacy",
      });
      setLocation("/dashboard");
    }
  };

  return (
    <div className="min-h-screen bg-background flex flex-col items-center py-12 px-4">
      <div className="text-center space-y-4 mb-12">
        <div className="flex items-center justify-center gap-2 mb-4">
          <BookOpen className="h-8 w-8 text-primary" />
          <span className="font-display font-bold text-2xl tracking-tight">Legacy</span>
        </div>
        <h1 className="text-3xl md:text-4xl font-display font-bold text-foreground">
          {step === 1 ? "Let's Start with You" : step === 2 ? "Your Family Context" : "Customize Your Experience"}
        </h1>
        <p className="text-muted-foreground font-serif text-lg max-w-xl mx-auto">
          {step === 1 
            ? "Help us personalize your story by sharing some basic details about yourself."
            : step === 2 
            ? "Adding your family members helps our AI ask better questions about the people you love."
            : "Tell us about your goals so we can tailor the prompts to what matters most."}
        </p>
        
        <div className="flex justify-center gap-2 mt-6">
          {[1, 2, 3].map((i) => (
            <div 
              key={i}
              className={`h-2 rounded-full transition-all duration-500 ${
                i === step ? "w-8 bg-primary" : i < step ? "w-2 bg-primary/40" : "w-2 bg-secondary"
              }`}
            />
          ))}
        </div>
      </div>

      <Card className="w-full max-w-2xl shadow-xl border-border/50">
        <CardContent className="p-8">
          {step === 1 && (
            <div className="space-y-8 animate-in fade-in slide-in-from-right-4 duration-500">
              <div className="flex justify-center">
                <div className="relative group cursor-pointer">
                  <Avatar className="h-32 w-32 border-4 border-white shadow-lg">
                    <AvatarImage src="" />
                    <AvatarFallback className="bg-primary/10 text-primary text-4xl font-display">
                      {profileData.firstName ? profileData.firstName[0].toUpperCase() : "?"}
                    </AvatarFallback>
                  </Avatar>
                  <div className="absolute inset-0 bg-black/40 rounded-full flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity">
                    <Camera className="h-8 w-8 text-white" />
                  </div>
                </div>
              </div>

              <div className="grid md:grid-cols-2 gap-6">
                <div className="space-y-2">
                  <Label htmlFor="firstName">First Name</Label>
                  <Input 
                    id="firstName" 
                    placeholder="e.g. Robert" 
                    value={profileData.firstName}
                    onChange={(e) => setProfileData({ ...profileData, firstName: e.target.value })}
                    className="h-11" 
                    data-testid="input-firstname"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="lastName">Last Name</Label>
                  <Input 
                    id="lastName" 
                    placeholder="e.g. Smith" 
                    value={profileData.lastName || ""}
                    onChange={(e) => setProfileData({ ...profileData, lastName: e.target.value })}
                    className="h-11"
                    data-testid="input-lastname"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="nickname">Nickname (Optional)</Label>
                  <Input 
                    id="nickname" 
                    placeholder="e.g. Bob, Dad, Pop-pop" 
                    value={profileData.nickname || ""}
                    onChange={(e) => setProfileData({ ...profileData, nickname: e.target.value })}
                    className="h-11"
                    data-testid="input-nickname"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="dob">Date of Birth</Label>
                  <div className="relative">
                    <Calendar className="absolute left-3 top-3 h-5 w-5 text-muted-foreground" />
                    <Input 
                      id="dob" 
                      type="date" 
                      value={profileData.dateOfBirth || ""}
                      onChange={(e) => setProfileData({ ...profileData, dateOfBirth: e.target.value })}
                      className="pl-10 h-11"
                      data-testid="input-dob"
                    />
                  </div>
                </div>
                <div className="space-y-2 md:col-span-2">
                  <Label htmlFor="pob">Place of Birth</Label>
                  <div className="relative">
                    <MapPin className="absolute left-3 top-3 h-5 w-5 text-muted-foreground" />
                    <Input 
                      id="pob" 
                      placeholder="City, State, Country" 
                      value={profileData.placeOfBirth || ""}
                      onChange={(e) => setProfileData({ ...profileData, placeOfBirth: e.target.value })}
                      className="pl-10 h-11"
                      data-testid="input-pob"
                    />
                  </div>
                </div>
              </div>
            </div>
          )}

          {step === 2 && (
            <div className="space-y-8 animate-in fade-in slide-in-from-right-4 duration-500">
              <div className="space-y-6">
                <div className="space-y-4">
                  <div className="flex items-center gap-2 text-lg font-display font-bold text-primary">
                    <Heart className="h-5 w-5" /> Spouse / Partner
                  </div>
                  <div className="grid md:grid-cols-2 gap-4">
                     <div className="space-y-2">
                        <Label>Name</Label>
                        <Input 
                          placeholder="Their name" 
                          value={profileData.spouseName || ""}
                          onChange={(e) => setProfileData({ ...profileData, spouseName: e.target.value })}
                          className="h-11"
                          data-testid="input-spouse-name"
                        />
                     </div>
                     <div className="space-y-2">
                        <Label>Anniversary (Optional)</Label>
                        <Input 
                          type="date" 
                          value={profileData.anniversary || ""}
                          onChange={(e) => setProfileData({ ...profileData, anniversary: e.target.value })}
                          className="h-11"
                          data-testid="input-anniversary"
                        />
                     </div>
                  </div>
                </div>

                <div className="space-y-4 pt-4 border-t">
                  <div className="flex items-center gap-2 text-lg font-display font-bold text-primary">
                    <Users className="h-5 w-5" /> Children
                  </div>
                  
                  {profileData.children.length > 0 && (
                    <div className="space-y-2">
                      {profileData.children.map((child, index) => (
                        <div key={index} className="flex items-center gap-2 p-3 bg-muted rounded-lg">
                          <div className="flex-1">
                            <div className="font-medium">{child.name}</div>
                            {child.birthDate && (
                              <div className="text-sm text-muted-foreground">{child.birthDate}</div>
                            )}
                          </div>
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => removeChild(index)}
                            data-testid={`button-remove-child-${index}`}
                          >
                            <X className="h-4 w-4" />
                          </Button>
                        </div>
                      ))}
                    </div>
                  )}
                  
                  <div className="space-y-4">
                    <div className="flex gap-4">
                      <Input 
                        placeholder="Child's Name" 
                        value={currentChild.name}
                        onChange={(e) => setCurrentChild({ ...currentChild, name: e.target.value })}
                        className="h-11"
                        data-testid="input-child-name"
                      />
                      <Input 
                        type="date" 
                        value={currentChild.birthDate}
                        onChange={(e) => setCurrentChild({ ...currentChild, birthDate: e.target.value })}
                        className="h-11 w-40"
                        data-testid="input-child-birthdate"
                      />
                    </div>
                    <Button 
                      variant="outline" 
                      size="sm" 
                      className="w-full border-dashed text-muted-foreground"
                      onClick={addChild}
                      data-testid="button-add-child"
                    >
                      + Add Child
                    </Button>
                  </div>
                </div>
              </div>
            </div>
          )}

          {step === 3 && (
            <div className="space-y-8 animate-in fade-in slide-in-from-right-4 duration-500">
               <div className="space-y-6">
                 <div className="space-y-3">
                   <Label className="text-base">What is the main reason you're writing this?</Label>
                   <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                     {["To share family history", "To pass down wisdom", "To process my life", "Just for fun"].map((goal) => (
                       <div 
                         key={goal} 
                         className={`flex items-center space-x-2 border rounded-lg p-4 cursor-pointer hover:bg-primary/5 hover:border-primary transition-colors ${
                           profileData.writingGoal === goal ? "bg-primary/5 border-primary" : ""
                         }`}
                         onClick={() => setProfileData({ ...profileData, writingGoal: goal })}
                         data-testid={`option-goal-${goal.toLowerCase().replace(/\s+/g, '-')}`}
                       >
                         <div className={`h-4 w-4 rounded-full border ${
                           profileData.writingGoal === goal ? "border-primary bg-primary" : "border-primary"
                         }`} />
                         <span className="font-medium">{goal}</span>
                       </div>
                     ))}
                   </div>
                 </div>

                 <div className="space-y-3">
                   <Label className="text-base">Is there any specific topic you want to focus on?</Label>
                   <Textarea 
                     placeholder="e.g. My time in the military, my career in architecture, or growing up on the farm..." 
                     className="min-h-[100px] resize-none"
                     value={profileData.focusTopics || ""}
                     onChange={(e) => setProfileData({ ...profileData, focusTopics: e.target.value })}
                     data-testid="textarea-focus-topics"
                   />
                 </div>

                 <div className="space-y-3">
                   <Label className="text-base">What tone do you want your story to have?</Label>
                   <div className="flex gap-4 flex-wrap">
                     {["Serious & Reflective", "Humorous & Light", "Fact-based", "Emotional"].map((tone) => (
                       <Button 
                         key={tone} 
                         variant={profileData.tone === tone ? "default" : "outline"}
                         className="rounded-full text-xs h-8"
                         onClick={() => setProfileData({ ...profileData, tone })}
                         data-testid={`button-tone-${tone.toLowerCase().replace(/\s+/g, '-').replace('&', 'and')}`}
                       >
                         {tone}
                       </Button>
                     ))}
                   </div>
                 </div>
               </div>
            </div>
          )}

          <div className="flex justify-between mt-12 pt-6 border-t">
            {step > 1 ? (
              <Button variant="ghost" onClick={() => setStep(step - 1)} data-testid="button-back">
                Back
              </Button>
            ) : (
              <div /> 
            )}
            
            <Button onClick={handleSave} className="min-w-[140px] gap-2" size="lg" disabled={isLoading} data-testid="button-continue">
              {isLoading ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" /> Saving...
                </>
              ) : step === 3 ? (
                <>
                  Finish Setup <Save className="h-4 w-4" />
                </>
              ) : (
                <>
                  Continue <ArrowRight className="h-4 w-4" />
                </>
              )}
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
